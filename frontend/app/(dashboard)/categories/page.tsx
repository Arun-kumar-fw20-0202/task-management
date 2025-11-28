// @ts-nocheck
'use client'
import DynamicModal from '@/components/dynamic-modal'
import { Button } from '@heroui/button'
import { useDisclosure } from '@heroui/modal'
import React from 'react'
import CreateCategoryForm from './_components/create-category-form'
import CategoryTable from './_components/category-table'
import CategoryAutocomplete from '@/components/autocomplete/task-category-autocomplete'

const Index = () => {
    const { isOpen, onOpen, onOpenChange } = useDisclosure()
    const [editing, setEditing] = React.useState(null)

    const openCreate = () => {
        setEditing(null)
        onOpen()
    }

    const handleEdit = (category) => {
        setEditing(category)
        onOpen()
    }

        const handleSuccess = () => {
            // close modal on success (toggle)
            onOpenChange()
            setEditing(null)
        }

    return (
        <div className='p-4'>
            <DynamicModal
                isOpen={isOpen}
                onOpen={onOpen}
                onOpenChange={onOpenChange}
                title={editing ? 'Edit Category' : 'Create Category'}
            >
                <CreateCategoryForm defaultValues={editing || undefined} onSuccess={handleSuccess} />
            </DynamicModal>
            <CategoryTable onEdit={handleEdit} 
                onCreate={() => {setEditing({}),onOpenChange()}}
            />
        </div>
    )
}

export default Index