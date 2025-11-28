// @ts-nocheck
import React from 'react'
import { useFetchCategories, useDeleteCategory } from '@/libs/mutation/categories/category-mutation'
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
} from '@heroui/table'
import { Button } from '@heroui/button'
import { Chip } from '@heroui/chip'
import { Tooltip } from '@heroui/tooltip'
import { DeleteIcon, EditIcon, EyeIcon } from '@/components/icons'
import { Input } from '@heroui/input'
import { PlusIcon } from 'lucide-react'

const columns = [
  { name: 'NAME', uid: 'name' },
  { name: 'DESCRIPTION', uid: 'description' },
  { name: 'COLOR', uid: 'color_code' },
  { name: 'STATUS', uid: 'is_active' },
  { name: 'ACTIONS', uid: 'actions' },
]

const statusColorMap = {
  true: 'success',
  false: 'danger',
}


const CategoryTable = ({ onEdit, onCreate }) => {
    const [filters, setFilters] = React.useState({});
    const { data: res, isLoading } = useFetchCategories(filters)
    const items = React.useMemo(() => (res && res.data) || [], [res])

    const deleteMutation = useDeleteCategory()

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this category?')) return
        try {
        await deleteMutation.mutateAsync(id)
        } catch (err) {
        console.error('delete failed', err)
        }
    }

    const renderCell = React.useCallback((category, columnKey) => {
        switch (columnKey) {
        case 'name':
            return <div className="font-medium">{category.name}</div>
        case 'description':
            return <div className="text-sm text-default-400">{category.description || '-'}</div>
        case 'color_code':
            return (
            <div className="flex items-center gap-2">
                <div style={{ width: 18, height: 18, background: category.color_code || '#000', borderRadius: 4, border: '1px solid rgba(0,0,0,0.1)' }} />
                <div className="text-sm">{category.color_code || '-'}</div>
            </div>
            )
        case 'is_active':
            return (
            <Chip className="capitalize" color={statusColorMap[category.is_active] || 'default'} size="sm" variant="flat">
                {category.is_active ? 'Active' : 'Inactive'}
            </Chip>
            )
        case 'actions':
            return (
            <div className="flex items-center gap-2">
                <Tooltip content="View">
                <Button isIconOnly variant="ghost" size="sm" onPress={() => alert(JSON.stringify(category, null, 2))}>
                    <EyeIcon />
                </Button>
                </Tooltip>
                <Tooltip content="Edit">
                <Button isIconOnly variant="ghost" size="sm" onPress={() => onEdit ? onEdit(category) : null}>
                    <EditIcon />
                </Button>
                </Tooltip>
                <Tooltip content="Delete">
                <Button isIconOnly variant="ghost" size="sm" color="danger" onPress={() => handleDelete(category._id)}>
                    <DeleteIcon />
                </Button>
                </Tooltip>
            </div>
            )
        default:
            return category[columnKey]
        }
    }, [onEdit, deleteMutation])

    var debounderTimer
    const HandleSearch = (e) => {
        const value = e.target.value
        clearTimeout(debounderTimer)
        debounderTimer = setTimeout(() => {
            setFilters((prev) => ({...prev, search: value}))
        }, 500)
    }


    const TopContent = () => {
        return (
            <div className="flex justify-between items-center">
                <div className="">
                    <h1 className="font-semibold text-lg">Categories</h1>
                    <p className="text-sm text-default-400">Manage your categories here</p>
                </div>
                <div className='flex justify-between gap-2 items-center'>
                    <Input placeholder="Search categories..." aria-label="Search categories" onChange={HandleSearch} />
                    <Button size='sm' isIconOnly color="primary" onPress={onCreate}>
                        <PlusIcon />
                    </Button>
                </div>
            </div>
        ) 
    }

    return (
        <Table aria-label="Categories table" topContent={<TopContent />}>
            <TableHeader columns={columns}>
                {(column) => (
                <TableColumn key={column.uid} align={column.uid === 'actions' ? 'center' : 'start'}>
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
    )
}

export default CategoryTable