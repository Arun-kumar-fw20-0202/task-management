const mongoose = require('mongoose');
const { UserModal, OrganizationModal } = require('../../models/user/User');
const { TaskModel } = require('../../models/task/task-schema');
const { SessionModel } = require('../../models/session/SessionSchema');
const { generateOrgNo } = require('../../utils/generate-orgNo');

// Helper to remove sensitive fields
const sanitize = (user) => {
	if (!user) return user;
	const u = user.toObject ? user.toObject() : { ...user };
	delete u.password;
	delete u.resetPasswordToken;
	delete u.resetPasswordExpires;
	return u;
};

// Create admin or employee
const CreateAdminOrEmployeeController = async (req, res) => {
	try {
		const creator = req.profile; // set by RoleVerifyMiddleware
		if (!creator) return res.status(401).json({ status: false, message: 'Unauthorized' });

		const {
			name,
			email,
			phone,
			password,
			role: requestedRole,
			activerole,
			owner,
			shop_name,
			orgName,
		} = req.body;

		if (!name || !phone || !password) return res.status(400).json({ status: false, message: 'name, phone and password are required' });

        const checkEmailOrPhoneExists = await UserModal.findOne({ $or: [ { email }, { phone } ] }).lean();
        if (checkEmailOrPhoneExists) {
            if (checkEmailOrPhoneExists.email === email) {
                return res.status(409).json({ status: false, message: 'Email already exists' });
            }
            if (checkEmailOrPhoneExists.phone === phone) {
                return res.status(409).json({ status: false, message: 'Phone number already exists' });
            }
        }

		// Determine allowed target roles based on creator
		const creatorRole = creator.activerole || creator.role?.[0];
		const allowedForCreator = creatorRole === 'superadmin' ? ['superadmin', 'admin', 'employee'] : (creatorRole === 'admin' ? ['employee'] : []);

		const targetRole = requestedRole || 'employee';
		if (!allowedForCreator.includes(targetRole)) return res.status(403).json({ status: false, message: 'You are not allowed to create this type of user' });

		// If creating admin (or superadmin) we create an Organization and assign orgNo
		let orgNoToAssign = req.body.orgNo;
		let organization = null;

		if (targetRole === 'admin' || targetRole === 'superadmin') {
			// create organization for admin
			const orgNo = await generateOrgNo();
			const orgPayload = {
				name: orgName || shop_name || `${name}'s Organization`,
				orgNo,
				userId: undefined, // set after user created
			};
			organization = await OrganizationModal.create(orgPayload);
			orgNoToAssign = organization.orgNo;
		} else {
			// employee: determine orgNo from creator (if admin) or from body (if superadmin creating employee for some org)
			if (creatorRole === 'admin') {
				orgNoToAssign = creator.orgNo; // employees inherit creator's org
			}
			if (!orgNoToAssign) return res.status(400).json({ status: false, message: 'orgNo is required for employee' });
			// verify organization exists
			const orgExists = await OrganizationModal.findOne({ orgNo: orgNoToAssign }).lean();
			if (!orgExists) return res.status(404).json({ status: false, message: 'Organization not found for provided orgNo' });
		}

		// Build user payload
		const userPayload = {
			name,
			email,
			phone,
			password,
			role: Array.isArray(requestedRole) ? requestedRole : [targetRole],
			activerole: activerole || targetRole,
			orgNo: orgNoToAssign,
			owner: Boolean(owner) || (targetRole === 'admin'),
			shop_name,
			createdBy: creator._id,
		};

		const newUser = await UserModal.create(userPayload);

		// if organization was created, link user
		if (organization) {
			organization.userId = newUser._id;
			await organization.save();
			newUser.orgNo = organization.orgNo;
			await newUser.save();
		}

		return res.status(201).json({ status: true, message: 'User created', data: sanitize(newUser) });
	} catch (err) {
		console.error('Create user error:', err);
		// duplicate key errors
		if (err.code === 11000) return res.status(409).json({ status: false, message: 'Duplicate value', error: err.keyValue });
		return res.status(500).json({ status: false, message: 'Server error', error: err.message });
	}
};

// Fetch users with filters, pagination, sorting
const GetUsersController = async (req, res) => {
	try {
		const { page = 1, limit = 20, sort = '-createdAt', search, status, orgNo, owner, createdBy, from, to, fields } = req.query;
		const q = {};
        // if activerole is superadmin then fetch all admins if activerole is admin then fetch all employees
        if(req.profile.activerole === 'superadmin') {
            q.activerole = 'admin';
        } else if(req.profile.activerole === 'admin') {
            q.activerole = 'employee';
        }
        

		if (status) q.status = status;
		if (orgNo) q.orgNo = orgNo;
		if (owner !== undefined) q.owner = owner === 'true';
		if (createdBy) {
			if (mongoose.Types.ObjectId.isValid(createdBy)) q.createdBy = createdBy;
		}
		if (from || to) {
			q.createdAt = {};
			if (from) q.createdAt.$gte = new Date(from);
			if (to) q.createdAt.$lte = new Date(to);
		}
		if (search) {
			const s = search.trim();
			q.$or = [
				{ name: { $regex: s, $options: 'i' } },
				{ email: { $regex: s, $options: 'i' } },
				{ phone: { $regex: s, $options: 'i' } },
				{ shop_name: { $regex: s, $options: 'i' } },
			];
		}

		const pageNum = Math.max(1, parseInt(page, 10));
        const perPage = Math.min(100, parseInt(limit, 10) || 20);
        let selectFields;
        if (fields) {
            const tokens = fields.split(',').map(s => s.trim()).filter(Boolean);
            const includesPassword = tokens.some(t => {
                const name = t.replace(/^[-+]/, '');
                return name === 'password' && !t.startsWith('-');
            });
            if (includesPassword) return res.status(400).json({ status: false, message: 'Selecting password field is not allowed' });
            selectFields = tokens.join(' ');
        } else {
            selectFields = '-password -resetPasswordToken -resetPasswordExpires';
        }

		const total = await UserModal.countDocuments(q);
		const items = await UserModal.find(q)
			.select(selectFields)
			.sort(sort)
			.skip((pageNum - 1) * perPage)
			.limit(perPage)
			.lean();

		return res.json({ status: true, data: items, meta: { total, page: pageNum, limit: perPage, pages: Math.ceil(total / perPage) } });
	} catch (err) {
		console.error('Get users error:', err);
		return res.status(500).json({ status: false, message: 'Server error', error: err.message });
	}
};

// Get single user
const GetUserByIdController = async (req, res) => {
	try {
		const { id } = req.params;
		if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ status: false, message: 'Invalid id' });
		const user = await UserModal.findById(id).select('-password -resetPasswordToken -resetPasswordExpires').lean();
		if (!user) return res.status(404).json({ status: false, message: 'User not found' });

		// Build a concise, fast aggregation to compute task summary for this user.
		// We scope to tasks where the user is assigned (assignedTo array contains their ObjectId).
		try {
			const now = new Date();
			const match = {  };
            match.assignedTo = { $in: [ new mongoose.Types.ObjectId(id) ] };
			if (user.orgNo) match.orgNo = user.orgNo;

			// We must unwind assignedToInfo and match the per-assignee entry so counts reflect
			// this user's assigned-to status (pending / in_progress / completed).
			const summary = await TaskModel.aggregate([
				{ $match: match },
				// unwind the assignedToInfo array so we can inspect the single assignee record
				{ $unwind: { path: "$assignedToInfo", preserveNullAndEmptyArrays: false } },
				// match only documents where this assignee entry belongs to the requested user
				{ $match: { "assignedToInfo.user_id": new mongoose.Types.ObjectId(id) } },
				{
					$facet: {
						total_assigned: [{ $count: "count" }],

						total_completed: [
							{ $match: { "assignedToInfo.status": "completed" } },
							{ $count: "count" }
						],

						in_progress: [
							{ $match: { "assignedToInfo.status": "in_progress" } },
							{ $count: "count" }
						],

						pending: [
							{ $match: { "assignedToInfo.status": "pending" } },
							{ $count: "count" }
						],

						// overdue relative to now and where the assignee hasn't completed their part
						overdue: [
							{ $match: { dueDate: { $lt: now }, "assignedToInfo.status": { $ne: "completed" } } },
							{ $count: "count" }
						],

						// group by task priority/status but only for tasks where this user is the assignee (we already filtered)
						tasks_by_priority: [
							{ $group: { _id: "$priority", count: { $sum: 1 } } }
						],

						tasks_by_status: [
							{ $group: { _id: "$status", count: { $sum: 1 } } }
						]
					}
				}
			]).allowDiskUse(false).exec();


			return res.json({ status: true, data: { user, summary } });
		} catch (err) {
			// Non-fatal: return user but log aggregation error
			console.error('User task summary error:', err);
			return res.json({ status: true, data: { user, summary: null } });
		}

	} catch (err) {
		console.error('Get user error:', err);
		return res.status(500).json({ status: false, message: 'Server error', error: err.message });
	}
};

// Update user
const UpdateUserController = async (req, res) => {
	try {
		const actor = req.profile;
		const { id } = req.params;
		if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ status: false, message: 'Invalid id' });

		const target = await UserModal.findById(id);
		if (!target) return res.status(404).json({ status: false, message: 'User not found' });

		// Authorization: admin can only edit employees within same org
		const actorRole = actor.activerole || actor.role?.[0];
		if (actorRole === 'admin') {
			if (target.orgNo !== actor.orgNo) return res.status(403).json({ status: false, message: 'Forbidden' });
			if (target.activerole !== 'employee') return res.status(403).json({ status: false, message: 'Admins can only modify employees' });
		}

		// Allowed updates
		const updatable = ['name', 'email', 'phone', 'status', 'shop_name', 'owner'];
		updatable.forEach((k) => { if (req.body[k] !== undefined) target[k] = req.body[k]; });

		// role changes only by superadmin
		if (req.body.activerole || req.body.role) {
			if (actorRole !== 'superadmin') return res.status(403).json({ status: false, message: 'Only superadmin can change roles' });
			if (req.body.activerole) target.activerole = req.body.activerole;
			if (req.body.role) target.role = Array.isArray(req.body.role) ? req.body.role : [req.body.role];
		}

		// password change - must be set on the document to trigger pre-save hook
		if (req.body.password) target.password = req.body.password;

		await target.save();
		return res.json({ status: true, message: 'User updated', data: sanitize(target) });
	} catch (err) {
		console.error('Update user error:', err);
		if (err.code === 11000) return res.status(409).json({ status: false, message: 'Duplicate value', error: err.keyValue });
		return res.status(500).json({ status: false, message: 'Server error', error: err.message });
	}
};

// Delete (soft) user
const DeleteUserController = async (req, res) => {
	try {
		const actor = req.profile;
		const { id } = req.params;
		if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ status: false, message: 'Invalid id' });
		const target = await UserModal.findById(id);
		if (!target) return res.status(404).json({ status: false, message: 'User not found' });

		const actorRole = actor.activerole || actor.role?.[0];
		if (actorRole === 'admin') {
			if (target.orgNo !== actor.orgNo) return res.status(403).json({ status: false, message: 'Forbidden' });
			if (target.activerole !== 'employee') return res.status(403).json({ status: false, message: 'Admins can only delete employees' });
		}

		// Soft delete: set status inactive and revoke sessions
		target.status = 'inactive';
		await target.save();

		// Revoke sessions
		await SessionModel.updateMany({ userId: target._id }, { $set: { revoked: true } }).catch(() => {});

		return res.json({ status: true, message: 'User deactivated' });
	} catch (err) {
		console.error('Delete user error:', err);
		return res.status(500).json({ status: false, message: 'Server error', error: err.message });
	}
};

module.exports = {
	CreateAdminOrEmployeeController,
	GetUsersController,
	GetUserByIdController,
	UpdateUserController,
	DeleteUserController,
};