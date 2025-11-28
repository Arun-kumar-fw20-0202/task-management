'use client'
import React from 'react'
import CreateUserModal from '@/components/create-user-modal'
import { useDisclosure } from '@heroui/modal';
import EmployeeTable from './_components/employee-table';

const Index = () => {
    const {isOpen, onOpen, onOpenChange} = useDisclosure();
    
    return (
        <div className='p-3 flex flex-col gap-3'>
            {/* <div className="flex justify-between items-center">
                <h1 className="flex-grow text-2xl font-semibold">
                    {userData?.activerole === 'superadmin' ? 'Admins' : 'Employees'}
                </h1>
                <Button color="primary" onPress={onOpen}>Create New Admin</Button>
            </div> */}
            <CreateUserModal 
                isOpen={isOpen} 
                onOpen={onOpen} 
                onOpenChange={onOpenChange}
            />
            <EmployeeTable 
                onCreateUser={onOpenChange}
            />
        </div>
    )
}

export default Index