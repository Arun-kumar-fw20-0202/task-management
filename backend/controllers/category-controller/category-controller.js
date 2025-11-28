const mongoose = require('mongoose')
const { TaskCategoryModel } = require('../../models/category/task-categories-schema')

// small helper to normalize output
const sanitize = (doc) => {
  if (!doc) return doc
  const d = doc.toObject ? doc.toObject() : { ...doc }
  delete d.__v
  return d
}

// Create category
const CreateCategoryController = async (req, res) => {
  try {
    const actor = req.profile
    if (!actor) return res.status(401).json({ status: false, message: 'Unauthorized' })

    const { name, description, color_code, is_active } = req.body
    if (!name || !name.trim()) return res.status(400).json({ status: false, message: 'Name is required' })

    const payload = {
      name: name.trim(),
      description: description ? String(description).trim() : undefined,
      color_code: color_code || undefined,
      is_active: typeof is_active === 'boolean' ? is_active : true,
      createdBy: actor._id || actor.id,
      orgNo: actor.orgNo || req.body.orgNo || undefined,
    }

    const category = await TaskCategoryModel.create(payload)
    return res.status(201).json({ status: true, message: 'Category created', data: sanitize(category) })
  } catch (err) {
    console.error('Create category error:', err)
    if (err.code === 11000) return res.status(409).json({ status: false, message: 'Duplicate value', error: err.keyValue })
    return res.status(500).json({ status: false, message: 'Server error', error: err.message })
  }
}

// List categories with filters, pagination, sorting
const GetCategoriesController = async (req, res) => {
  try {
    const actor = req.profile
    const { page = 1, limit = 20, sort = '-createdAt', search, is_active, orgNo, createdBy, from, to, fields } = req.query
    const q = {}

    // scope by org for non-superadmin users
    const actorRole = actor?.activerole || actor?.role?.[0]
    // if (actorRole && actorRole !== 'superadmin') {
    //   q.orgNo = actor.orgNo
    // } else if (orgNo) {
    //   q.orgNo = orgNo
    // }

    if (typeof is_active !== 'undefined') {
      // allow strings 'true'/'false'
      q.is_active = String(is_active) === 'true'
    }

    if (createdBy && mongoose.Types.ObjectId.isValid(createdBy)) q.createdBy = createdBy

    if (from || to) {
      q.createdAt = {}
      if (from) q.createdAt.$gte = new Date(from)
      if (to) q.createdAt.$lte = new Date(to)
    }

    if (search) {
      const s = String(search).trim()
      q.$or = [
        { name: { $regex: s, $options: 'i' } },
        { description: { $regex: s, $options: 'i' } },
      ]
    }

    const pageNum = Math.max(1, parseInt(page, 10))
    const perPage = Math.min(200, Math.max(1, parseInt(limit, 10) || 20))
    const selectFields = fields ? fields.split(',').join(' ') : ''

    const total = await TaskCategoryModel.countDocuments(q)
    const items = await TaskCategoryModel.find(q)
      .select(selectFields)
      .sort(sort)
      .skip((pageNum - 1) * perPage)
      .limit(perPage)
      .lean()

    return res.json({ status: true, data: items, meta: { total, page: pageNum, limit: perPage, pages: Math.ceil(total / perPage) } })
  } catch (err) {
    console.error('Get categories error:', err)
    return res.status(500).json({ status: false, message: 'Server error', error: err.message })
  }
}

// Get single category
const GetCategoryByIdController = async (req, res) => {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ status: false, message: 'Invalid id' })

    const category = await TaskCategoryModel.findById(id).lean()
    if (!category) return res.status(404).json({ status: false, message: 'Category not found' })

    // scope check: if user is not superadmin ensure orgNo matches
    const actor = req.profile
    const actorRole = actor?.activerole || actor?.role?.[0]
    if (actorRole && actorRole !== 'superadmin' && category.orgNo && actor.orgNo && category.orgNo !== actor.orgNo) {
      return res.status(403).json({ status: false, message: 'Forbidden' })
    }

    return res.json({ status: true, data: category })
  } catch (err) {
    console.error('Get category error:', err)
    return res.status(500).json({ status: false, message: 'Server error', error: err.message })
  }
}

// Update category
const UpdateCategoryController = async (req, res) => {
  try {
    const actor = req.profile
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ status: false, message: 'Invalid id' })

    const category = await TaskCategoryModel.findById(id)
    if (!category) return res.status(404).json({ status: false, message: 'Category not found' })

    const actorRole = actor?.activerole || actor?.role?.[0]
    if (actorRole && actorRole !== 'superadmin' && category.orgNo && actor.orgNo && category.orgNo !== actor.orgNo) {
      return res.status(403).json({ status: false, message: 'Forbidden' })
    }

    const updatable = ['name', 'description', 'color_code', 'is_active']
    updatable.forEach((k) => { if (req.body[k] !== undefined) category[k] = req.body[k] })

    await category.save()
    return res.json({ status: true, message: 'Category updated', data: sanitize(category) })
  } catch (err) {
    console.error('Update category error:', err)
    if (err.code === 11000) return res.status(409).json({ status: false, message: 'Duplicate value', error: err.keyValue })
    return res.status(500).json({ status: false, message: 'Server error', error: err.message })
  }
}

// Delete (soft) category
const DeleteCategoryController = async (req, res) => {
  try {
    const actor = req.profile
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ status: false, message: 'Invalid id' })

    const category = await TaskCategoryModel.findById(id)
    if (!category) return res.status(404).json({ status: false, message: 'Category not found' })

    const actorRole = actor?.activerole || actor?.role?.[0]
    if (actorRole && actorRole !== 'superadmin' && category.orgNo && actor.orgNo && category.orgNo !== actor.orgNo) {
      return res.status(403).json({ status: false, message: 'Forbidden' })
    }

    // Soft delete: mark inactive
    category.is_active = false
    await category.save()

    return res.json({ status: true, message: 'Category deactivated' })
  } catch (err) {
    console.error('Delete category error:', err)
    return res.status(500).json({ status: false, message: 'Server error', error: err.message })
  }
}

module.exports = {
  CreateCategoryController,
  GetCategoriesController,
  GetCategoryByIdController,
  UpdateCategoryController,
  DeleteCategoryController,
}
