"use client"
import React, { useState } from 'react'
import CreateTaskForm from './_component/create-task-form'
import { useDisclosure } from '@heroui/modal'
import DynamicModal from '@/components/dynamic-modal'
import { Button } from '@heroui/button'
import TaskTable from './_component/task-table'
import { useSelector } from 'react-redux'
import EmployeeTaskPage from './_component/employee-task-page'

const Index = () => {
  const userdata = useSelector((state: any) => state.auth.user?.data);
  const activerole = userdata?.activerole;
  
  const { isOpen, onOpen, onOpenChange } = useDisclosure()
  const [editingTask, setEditingTask] = useState(null)

  const openCreate = () => {
    setEditingTask(null)
    onOpen()
  }

  const openEdit = (task : any) => {
    // prefer assignedToInfo if available; otherwise pass task as-is
    console.log('Editing task:', task)
    setEditingTask(task)
    onOpen()
  }

  const handleSuccess = () => {
    setEditingTask(null)
    // toggle/close modal
    onOpenChange()
  }

  return (
    <div className=''>
      <DynamicModal type='drawer' size='3xl' isOpen={isOpen} onOpen={onOpen} onOpenChange={onOpenChange} title={editingTask ? "Edit Task" : "Create Task"}>
        <CreateTaskForm defaultValues={editingTask} onSuccess={handleSuccess} />
      </DynamicModal>
      {activerole == 'admin' || activerole == 'superadmin' ? (
        <TaskTable onEdit={openEdit} onCreate={openCreate} />
      )
      : (
        <EmployeeTaskPage />
      )
    }
    </div>
  )
}

export default Index