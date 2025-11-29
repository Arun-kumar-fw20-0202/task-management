'use client'
import React from 'react'
import ActivityItem from './ActivityItem'

type Props = {
  activities: any[]
  selectedUserId: string
  userdata: any
  taskId: string
  onDelete: (activityId: string) => Promise<void>
  showDeleted?: boolean
}

export default function ActivityList({ activities, selectedUserId, userdata, taskId, onDelete, showDeleted = false }: Props) {
  const items = Array.isArray(activities) ? activities.slice() : []

  const filtered = items.filter((a) => {
    if (!showDeleted && a.status === 'deleted') return false
    if (selectedUserId === 'all') return true
    return String(a.user_id?._id || a.user_id) === String(selectedUserId)
  })

  return (
    <div className="space-y-3">
      {filtered.map((act: any, idx: number) => (
        <ActivityItem key={act._id} act={act} index={idx} total={filtered.length} userdata={userdata} taskId={taskId} onDelete={onDelete} />
      ))}
    </div>
  )
}
