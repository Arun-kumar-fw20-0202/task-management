'use client'
import React from 'react'
import CreateUserModal from '@/components/create-user-modal'
import { useDisclosure } from '@heroui/modal';
import EmployeeTable from './_components/employee-table';

const Index = () => {
    const {isOpen, onOpen, onOpenChange} = useDisclosure();
    const [selectedUser, setSelectedUser] = React.useState(null)

    const openCreate = () => {
        setSelectedUser(null)
        onOpen()
    }

    const openEdit = (user: any) => {
        setSelectedUser(user)
        onOpenChange()
    }

    return (
        <div className='p-3 flex flex-col gap-3'>
            <CreateUserModal 
                isOpen={isOpen} 
                onOpen={onOpen} 
                onOpenChange={onOpenChange}
                initialData={selectedUser}
            />
            <EmployeeTable 
                onCreateUser={openCreate}
                onEditUser={openEdit}
            />
        </div>
    )
}

export default Index