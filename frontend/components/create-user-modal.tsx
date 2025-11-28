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

const CreateUserModal = ({ isOpen, onOpen, onOpenChange } : any) => {
    return (
        <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
            <ModalContent>
                {(onClose) => (
                    <>
                        <ModalHeader className="flex flex-col gap-1">Create User</ModalHeader>
                        <ModalBody>
                            <CreateUserForm />
                        </ModalBody>
                        <ModalFooter>
                            {/* <Button color="danger" variant="light" onPress={onClose}>Close</Button>
                            <Button color="primary" onPress={onClose}>Action</Button> */}
                        </ModalFooter>
                    </>
                )}
            </ModalContent>
        </Modal>  
    )
}

export default CreateUserModal