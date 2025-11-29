'use client'
import React, { useState, useCallback } from 'react'
import ActivityFilter from './ActivityFilter'
import ActivityList from './ActivityList'
import { useDeleteTaskActivity } from '@/libs/mutation/task/task-mutation'
import { useSelector } from 'react-redux'

type Props = {
  task: any
  userdata: any
}

export default function ActivityPanel({ task, userdata }: Props) {
    const assignedUsers = Array.isArray(task?.assignedToInfo) ? task.assignedToInfo : []
    const activities = Array.isArray(task?.activity) ? task.activity : []
    const [selectedUserId, setSelectedUserId] = useState<string>('all')
    const [showDeleted, setShowDeleted] = useState<boolean>(false)

    const deleteHook = useDeleteTaskActivity()

    const handleDelete = useCallback(async (activityId: string) => {
        const ok = window.confirm('Delete this activity?')
        if (!ok) return
        try {
        await deleteHook.mutateAsync({ taskId: String(task._id), activityId })
        } catch (err) {
        console.error('delete activity error', err)
        }
    }, [deleteHook, task])

    return (
        <div>
            {userdata?.activerole === 'admin' && (
                <div className="mb-4 flex items-center justify-between">
                    <ActivityFilter assignedUsers={assignedUsers} selectedUserId={selectedUserId} onSelect={setSelectedUserId} />
                    <div className="flex items-center gap-2">
                    <label className="text-sm text-default-600">Show deleted</label>
                    <input type="checkbox" checked={showDeleted} onChange={(e) => setShowDeleted(e.target.checked)} />
                    </div>
                </div>
            )}

            <ActivityList activities={activities} selectedUserId={selectedUserId} userdata={userdata} taskId={String(task._id)} onDelete={handleDelete} showDeleted={showDeleted} />
        </div>
    )
}
