// @ts-nocheck
'use client'
import React from 'react'
import { useFetchUsers, useUpdateUser } from '@/libs/mutation/user/user-mutation'
import {
    Table,
    TableHeader,
    TableColumn,
    TableBody,
    TableRow,
    TableCell,

} from '@heroui/table'

import { Button, IconButton } from '@heroui/button'
import { Chip } from '@heroui/chip'
import { Tooltip } from '@heroui/tooltip'
import { User } from '@heroui/user'
import { Input } from '@heroui/input'
import { DeleteIcon, EditIcon, EyeIcon } from '@/components/icons'
import { PlusIcon } from 'lucide-react'
import { useSelector } from 'react-redux'
import Link from 'next/link'
import { Switch } from '@heroui/switch'

export const columns = [
    { name: 'NAME', uid: 'name' },
    { name: 'PHONE', uid: 'phone' },
    { name: 'ROLE', uid: 'activerole' },
    { name: 'STATUS', uid: 'status' },
    { name: 'ACTIONS', uid: 'actions' },
]

const statusColorMap = {
    active: 'success',
    inactive: 'danger',
    suspended: 'warning',
}

const EmployeeTable = ({onCreateUser=() => {}, onEditUser = () => {}}: any) => {
    const userData = useSelector((state: any) => state.auth.user?.data);
    const activerole = userData?.activerole;
    const [filters, setFilters] = React.useState({});
    const { data: employeeData, isLoading } = useFetchUsers( { ...filters } )
    const items = React.useMemo(() => (employeeData && employeeData.data) || [], [employeeData])
    const { mutateAsync: SuspendUser, isPending: suspending } = useUpdateUser()

    const HandleSuspend = (user) => {
        try {
            const newStatus = user.status === 'suspended' ? 'active' : 'suspended';
            SuspendUser({ id: user._id, payload: { status: newStatus } });
        } catch (err) {
            console.error('Failed to suspend/unsuspend user', err);
        }
    }

    const renderCell = React.useCallback((user, columnKey) => {
        switch (columnKey) {
            case 'name':
                return (
                    <User name={user.name} description={user.email} avatarProps={{ radius: 'lg', src: user.avatar }}>
                        {user.email}
                    </User>
                )
            case 'phone':
                return <div className="text-sm">{user.phone || '-'}</div>
            // case 'email': return <div className="text-sm">{user.email || '-'}</div>
            case 'activerole':
                return <div className="capitalize text-sm">{user.activerole || (user.role && user.role[0])}</div>
            case 'status':
                return (
                    <Chip className="capitalize border-none" color={statusColorMap[user.status] || 'default'} size="sm" variant="dot">
                        {user.status || 'unknown'}
                    </Chip>
                )
            case 'actions':
                return (
                    <div className="flex gap-2 justify-center">
                        <Tooltip content="View">
                            <Button color='primary' size='sm' isIconOnly as={Link} href={`/admins/${user?._id}`}>
                                <EyeIcon icon="edit" variant="light" />
                            </Button>
                        </Tooltip>
                        <Tooltip content="Edit User">
                            <Button size='sm' isIconOnly onPress={() => onEditUser(user)}>
                                <EditIcon icon="edit" variant="light" />
                            </Button>
                        </Tooltip>
                        <Tooltip content="Delete User">
                            <Button size='sm' isIconOnly color='danger'>
                                <DeleteIcon icon="trash" variant="light" color="danger" />
                            </Button>
                        </Tooltip>
                        <Tooltip content="Suspend User">
                            <Switch onValueChange={() => HandleSuspend(user)} isSelected={user.status === 'suspended'} />
                        </Tooltip>
                    </div>
                )
                
            default:
                return user[columnKey]
        }
    }, [])

    var deboundertimer;
    const HandleSearch = (e) => {
        const value = e.target.value;
        clearTimeout(deboundertimer);
        deboundertimer = setTimeout(() => {
            setFilters((prev) => ({...prev, search: value}))
        }, 500);
    }

    const TopContent = () => {
        return (
            <div className="flex justify-between items-center">
                <div className="">
                    <h1 className="font-semibold text-lg">
                        {activerole === 'superadmin' ? 'Admins' : 'Employees'}
                    </h1>
                    <p className="text-sm text-default-500">Manage your team members here.</p>
                </div>
                <div className='flex gap-2 items-center'>
                    <Input placeholder="Search employees..."  onChange={HandleSearch} />
                    <Button color="primary" onPress={onCreateUser} size='sm' isIconOnly>
                        <PlusIcon />
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <>
            <Table aria-label="Employees table" topContent={<TopContent />} classNames={{
                th: "bg-primary text-white",
                td: "border-b border-default-200 border-r",
            }}>
                <TableHeader columns={columns}>
                    {(column) => (
                        <TableColumn key={column.uid} align={column.uid === 'status' ? 'center' : 'start'}>
                            {column.name}
                        </TableColumn>
                    )}
                </TableHeader>

                <TableBody items={items}>
                    {(item) => (
                        <TableRow key={item._id}>
                            {(columnKey) => <TableCell>{renderCell(item, columnKey)}</TableCell>}
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </>
    )
}

export default EmployeeTable