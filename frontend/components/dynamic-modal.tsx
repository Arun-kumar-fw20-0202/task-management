import { Button } from "@heroui/button";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter
} from "@heroui/modal";
import React from 'react'

const DynamicModal = ({ isOpen, onOpen, onOpenChange , title , footerContent, size='lg', children } : any) => {
    return (
        <Modal isOpen={isOpen} onOpenChange={onOpenChange} scrollBehavior="inside" size={size}>
            <ModalContent>
                {(onClose) => (
                    <>
                        <ModalHeader className="flex flex-col gap-1">{title}</ModalHeader>
                        <ModalBody>
                            {children}
                        </ModalBody>
                        {footerContent && (
                            <ModalFooter>
                                {footerContent}
                            </ModalFooter>
                        )}
                    </>
                )}
            </ModalContent>
        </Modal>  
    )
}

export default DynamicModal