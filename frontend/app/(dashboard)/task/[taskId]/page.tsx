'use client'
import React, { useState } from 'react'
import { useSelector } from 'react-redux'
import { useParams } from 'next/navigation'
import {
    useAddTaskActivity,
    useFetchTaskById,
    useUpdateAssigneeStatus,
    useDeleteTaskActivity,
} from '@/libs/mutation/task/task-mutation'
import { Calendar, Clock, Users, Paperclip, Activity, CheckCircle2, AlertCircle, Circle, Trash2 } from 'lucide-react'
import { Button } from '@heroui/button'
import { Avatar } from '@heroui/avatar'
import { Card } from '@heroui/card'
import Link from 'next/link'
import { Chip } from '@heroui/chip'

type ActivityInput = { action: string; details?: string }

const Index = () => {
    const userdata = useSelector((state: any) => state.auth.user?.data)
    const params = useParams()
    const { taskId } = params

    const addActivity = useAddTaskActivity() as any
    const updateStatus = useUpdateAssigneeStatus() as any
    const deleteActivity = useDeleteTaskActivity() as any

    const [activityInputs, setActivityInputs] = useState<Record<string, ActivityInput>>({})

    const { data: mainData, isLoading, isError } = useFetchTaskById(taskId, {
        enabled: Boolean(taskId),
    }) as any
    const singleTask = mainData?.data || mainData
    const currentUserId = userdata?.id || userdata?._id

    const IsTaskCompleted = (task: any) => {
        const assignee = task.assignedToInfo?.find(
            (a: any) => String(a.user_id?._id) === String(currentUserId),
        )
        return assignee?.status === 'completed'
    }

    // overall task completed flag
    const isTaskCompleted = String(singleTask?.status || '').toLowerCase() === 'completed'

    const handleChangeActivity = (userId: string, value: string) => {
        setActivityInputs((prev) => ({ ...prev, [userId]: { ...(prev[userId] || { action: '' }), action: value } }))
    }

    const handleAddActivity = async (assigneeUserId: string) => {
        const input = activityInputs[assigneeUserId]
        const actionText = input?.action?.trim() || `${userdata?.name || 'User'} performed an action`

        try {
            await addActivity.mutateAsync({
                taskId,
                payload: {
                    user_id: currentUserId,
                    action: actionText,
                    timestamp: new Date().toISOString(),
                },
            })
            setActivityInputs((prev) => ({ ...prev, [assigneeUserId]: { action: '' } }))
        } catch (err) {
            console.error('addActivity error', err)
        }
    }

    const handleUpdateStatus = async (assigneeUserId: string, status: string) => {
        try {
            await updateStatus.mutateAsync({
                taskId,
                assigneeId: assigneeUserId,
                status,
            })

            await addActivity.mutateAsync({
                taskId,
                payload: {
                    user_id: currentUserId,
                    action: `${userdata?.name || 'User'} status to ${status}`,
                    timestamp: new Date().toISOString(),
                },
            })
        } catch (err) {
            console.error('updateStatus error', err)
        }
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-default-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
                    <p className="mt-4 text-default-600">Loading task...</p>
                </div>
            </div>
        )
    }

    if (isError) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-default-50">
                <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
                    <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-3" />
                    <h3 className="text-lg font-semibold text-red-900 text-center mb-2">Error Loading Task</h3>
                    <p className="text-red-700 text-center">Unable to load task details. Please try again.</p>
                </div>
            </div>
        )
    }

    if (!singleTask) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-default-50">
                <div className="text-center">
                    <p className="text-default-600">No task found</p>
                </div>
            </div>
        )
    }

    const fmt = (s?: string) => (s ? new Date(s).toLocaleDateString('en-US', { 
        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
    }) : '-')
    
    const sortedActivity = singleTask.activity

    // prepare activity item elements with permission checks to keep JSX cleaner
    const activityItems = Array.isArray(sortedActivity)
        ? sortedActivity.map((act: any, index: number) => {
            const uid = userdata?.id || userdata?._id
            const actorRole = userdata?.activerole
            const isOwner = String(act.user_id?._id || act.user_id) === String(uid)
            const isAdmin = actorRole === 'admin' || actorRole === 'superadmin'
            const canDelete = isOwner || isAdmin

            return (
                <div key={act._id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                        <Avatar name={act.user_id?.name} size="sm" className="mb-1" color='primary' />
                        {index < sortedActivity.length - 1 && (
                            <div className="w-0.5 flex-1 bg-default-200 mt-1"></div>
                        )}
                    </div>
                    <div className="flex-1 pb-4 even:bg-default-100 p-3 rounded-lg">
                        <div className="flex items-start justify-between">
                            <p className="text-sm font-bold mb-1 capitalize">{act.user_id?.name} • <span className='text-xs lowercase text-default-600 font-semibold'>{`( ${act?.user_id?.email} ) `} <span className='text-danger capitalize italic'>{act.status == 'deleted' && `( This activity was deleted ${act?.user_id?.name} )`}</span> </span></p>
                            {canDelete && (
                                <div className="ml-2">
                                    <Button color="danger" isIconOnly size='sm' variant="flat"
                                        onPress={async () => {
                                            try {
                                                const ok = window.confirm('Delete this activity?')
                                                if (!ok) return
                                                await deleteActivity.mutateAsync({ taskId, activityId: act._id })
                                            } catch (err) {
                                                console.error('delete activity error', err)
                                            }
                                        }}
                                        isDisabled={deleteActivity.isLoading}
                                    >
                                        <Trash2 className='h-4 w-4' />
                                    </Button>
                                </div>
                            )}
                        </div>

                        <p className="text-sm mb-1">{act.action}</p>
                        {/* <Chip>{act?.status}</Chip> */}
                        <p className="text-xs text-default-500">
                            {fmt(act.timestamp)} • User: {String(act.user_id?._id || act.user_id) === String(userdata?.id || userdata?._id) ? 'You' : act.user_id?.name}
                        </p>
                    </div>
                </div>
            )})
        : []

    const getPriorityColor = (priority: string) => {
        switch(priority?.toLowerCase()) {
            case 'high': return 'bg-red-100 text-red-800 border-red-200'
            case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
            case 'low': return 'bg-green-100 text-green-800 border-green-200'
            default: return 'bg-default-100 text-default-800 border-default-200'
        }
    }

    const getStatusColor = (status: string) => {
        switch(status?.toLowerCase()) {
            case 'completed': return 'bg-green-100 text-green-800 border-green-200'
            case 'in_progress': return 'bg-primary-100 text-primary-800 border-primary-200'
            case 'todo': return 'bg-default-100 text-default-800 border-default-200'
            default: return 'bg-default-100 text-default-800 border-default-200'
        }
    }

    const getStatusIcon = (status: string) => {
        switch(status?.toLowerCase()) {
            case 'completed': return <CheckCircle2 className="h-5 w-5 text-green-600" />
            case 'in_progress': return <Circle className="h-5 w-5 text-primary-600 fill-primary-200" />
            case 'todo': return <Circle className="h-5 w-5 text-default-400" />
            default: return <Circle className="h-5 w-5 text-default-400" />
        }
    }

    return (
        <div className="min-h-screen py-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header */}
                
                <Card className="rounded-lg shadow-sm border border-default-200 p-6 mb-6">
                    <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                            <h1 className="text-3xl font-bold">{singleTask.title}</h1>
                            <p className="text-sm text-default-500">Task ID: {singleTask._id}</p>
                        </div>
                        <div className="flex gap-2">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getPriorityColor(singleTask.priority)}`}>
                                {singleTask.priority}
                            </span>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(singleTask.status)}`}>
                                {singleTask.status}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-6 text-sm text-default-600">
                        <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            <span>Created {fmt(singleTask.createdAt)}</span>
                        </div>
                    </div>
                </Card>

                {/* Description */}
                <Card className="rounded-lg shadow-sm border border-default-200 p-6 mb-6">
                    <h2 className="text-lg font-semibold mb-3">Description</h2>
                    <p className="text-default-700 leading-relaxed">{singleTask.description || 'No description provided'}</p>
                </Card>

                {/* Dates Section */}
                <Card className=" rounded-lg shadow-sm border border-default-200 p-6 mb-6">
                    <h2 className="text-lg font-semibold  mb-4 flex items-center gap-2">
                        <Clock className="h-5 w-5" />
                        Important Dates
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Card className="flex items-center gap-3 p-3 rounded-lg">
                            <Calendar className="h-5 w-5 text-default-400" />
                            <div>
                                <p className="text-xs font-medium text-default-500">Due Date</p>
                                <p className="text-sm font-semibold ">{fmt(singleTask.dueDate)}</p>
                            </div>
                        </Card>
                        <Card className="flex items-center gap-3 p-3 rounded-lg">
                            <Clock className="h-5 w-5 text-default-400" />
                            <div>
                                <p className="text-xs font-medium text-default-500">Reminder</p>
                                <p className="text-sm font-semibold ">
                                    {singleTask.reminder?.is_enabled ? fmt(singleTask.reminder.reminder_date) : 'Not set'}
                                </p>
                            </div>
                        </Card>
                    </div>
                </Card>

                {/* Assignees */}
                <Card className="rounded-lg shadow-sm border border-default-200 p-6 mb-6">
                    <h2 className="text-lg font-semibold  mb-4 flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Assigned Team Members
                    </h2>
                    {Array.isArray(singleTask.assignedToInfo) && singleTask.assignedToInfo.length > 0 ? (
                        <div className="space-y-4">
                            {singleTask.assignedToInfo.map((assignee: any) => {
                                const userId = String(assignee.user_id)
                                return (
                                    <div key={assignee._id} className="border border-default-200 rounded-lg p-4 hover:border-default-300 transition-colors">
                                        <div className="flex items-start justify-between mb-3">
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white font-semibold">
                                                    {assignee.name?.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="font-semibold ">{assignee.name}</p>
                                                    <p className="text-sm text-default-500">{assignee.email}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {getStatusIcon(assignee.status)}
                                                <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(assignee.status)}`}>
                                                    {assignee.status?.replace('_', ' ')}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 mb-3 text-sm">
                                            <div className="border border-default-300 p-2 rounded">
                                                <span className="text-default-500">Started:</span>
                                                <span className="ml-2 ">{assignee.started_at ? fmt(assignee.started_at) : 'Not Started'}</span>
                                            </div>
                                            <div className="border border-default-300 p-2 rounded">
                                                <span className="text-default-500">Completed:</span>
                                                <span className="ml-2 ">
                                                    {assignee.completed_at ? fmt(assignee.completed_at) : 'Incomplete'}
                                                </span>
                                            </div>
                                        </div>

                                        {userdata?.activerole == 'employee' && (
                                            <>
                                                <div className="flex flex-wrap gap-2 mb-3">
                                                    {assignee.status !== 'in_progress' && !isTaskCompleted && (
                                                        <Button size='sm' color='primary' variant='flat' onPress={() => handleUpdateStatus(userId, 'in_progress')} isDisabled={updateStatus.isLoading}>
                                                            In Progress
                                                        </Button>
                                                    )}
                                                    {assignee.status !== 'completed' && assignee?.status == 'in_progress' && !isTaskCompleted && (
                                                        <Button size='sm' color='success' variant='flat' onPress={() => handleUpdateStatus(userId, 'completed')} isDisabled={updateStatus.isLoading}>Complete</Button>
                                                    )}
                                                </div>

                                                {assignee.status !== 'completed' && !isTaskCompleted && (
                                                    <div className="flex gap-2">
                                                        <input
                                                            type="text"
                                                            value={activityInputs[userId]?.action || ''}
                                                            onChange={(e) => handleChangeActivity(userId, e.target.value)}
                                                            placeholder="Add activity update..."
                                                            className="flex-1 px-3 py-2 text-sm border border-default-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                                        />
                                                        <button
                                                            onClick={() => handleAddActivity(userId)}
                                                            disabled={addActivity.isLoading}
                                                            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700 disabled:opacity-50 transition-colors"
                                                        >
                                                            Add
                                                        </button>
                                                    </div>
                                                )}

                                            </>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-default-500">
                            <Users className="h-12 w-12 mx-auto mb-2 text-default-300" />
                            <p>No team members assigned yet</p>
                        </div>
                    )}
                </Card>

                {/* Attachments */}
                {singleTask.attachments.length > 0 && (
                    <Card className="rounded-lg shadow-sm border border-default-200 p-6 mb-6">
                        <h2 className="text-lg font-semibold  mb-4 flex items-center gap-2">
                            <Paperclip className="h-5 w-5" />
                            Attachments
                        </h2>
                        {Array.isArray(singleTask.attachments) && singleTask.attachments.length > 0 ? (
                            <div className="space-y-2">
                                {singleTask.attachments.map((att: any) => (
                                    <Link
                                        key={att._id}
                                        href={att.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex items-center gap-3 p-3 border border-default-200 rounded-lg hover:bg-default-50 hover:border-primary-300 transition-colors group"
                                    >
                                        <Paperclip className="h-5 w-5 text-default-400 group-hover:text-primary-500" />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-primary-600 truncate group-hover:text-primary-700">
                                                {att.url}
                                            </p>
                                            <p className="text-xs text-default-500">Uploaded {fmt(att.uploaded_at)}</p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-default-500">
                                <Paperclip className="h-12 w-12 mx-auto mb-2 text-default-300" />
                                <p>No attachments</p>
                            </div>
                        )}
                    </Card>
                )}

                {/* Activity Timeline */}
                <Card className="rounded-lg shadow-sm border border-default-200 p-6">
                    <h2 className="text-lg font-semibold  mb-4 flex items-center gap-2">
                        <Activity className="h-5 w-5" />
                        Activity Timeline ({sortedActivity.length})
                    </h2>
                    {sortedActivity.length === 0 ? (
                        <div className="text-center py-8 text-default-500">
                            <Activity className="h-12 w-12 mx-auto mb-2 text-default-300" />
                            <p>No activity recorded yet</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {activityItems}
                        </div>
                    )}
                </Card>
            </div>
        </div>
    )
}

export default Index