import CreateUserForm from "@/app/(dashboard)/admins/_components/user-user-form";
import { Button } from "@heroui/button";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter
} from "@heroui/modal";
import React from 'react'

const CreateUserModal = ({ isOpen, onOpen, onOpenChange, initialData, onSuccess } : any) => {
    return (
        <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
            <ModalContent>
                {(onClose: any) => (
                    <>
                        <ModalHeader className="flex flex-col gap-1">{initialData ? 'Edit User' : 'Create User'}</ModalHeader>
                        <ModalBody>
                            <CreateUserForm initialData={initialData} onClose={() => {
                                // close the modal
                                onClose()
                                if (typeof onSuccess === 'function') onSuccess()
                            }} />
                        </ModalBody>
                        <ModalFooter>
                        </ModalFooter>
                    </>
                )}
            </ModalContent>
        </Modal>  
    )
}

export default CreateUserModal