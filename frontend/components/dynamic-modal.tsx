import { Button } from "@heroui/button";
import { Drawer, DrawerBody, DrawerContent, DrawerFooter, DrawerHeader } from "@heroui/drawer";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter
} from "@heroui/modal";
import React from 'react'

const DynamicModal = ({ isOpen, onOpen, onOpenChange , title , footerContent, size='lg', type='modal', children } : any) => { // type can be 'modal' or 'drawer'
    if(type == 'modal'){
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

    if(type == 'drawer'){
        return (
            <Drawer isOpen={isOpen} onOpenChange={onOpenChange} size={size}>
                <DrawerContent>
                    {(onClose) => (
                        <>
                            <DrawerHeader className="flex flex-col gap-1">{title}</DrawerHeader>
                            <DrawerBody>
                                {children}
                            </DrawerBody>
                            {footerContent && (
                                <DrawerFooter>
                                    {footerContent}
                                </DrawerFooter>
                            )}
                        </>
                    )}
                </DrawerContent>
            </Drawer>
        )
    }
}

export default DynamicModal