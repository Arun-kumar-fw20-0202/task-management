import { Avatar, AvatarGroup } from '@heroui/avatar'
import { Card } from '@heroui/card'
import { Chip } from '@heroui/chip'
import { Tooltip } from '@heroui/tooltip'
import dayjs from 'dayjs'
import Link from 'next/link'
import React from 'react'
import { useSelector } from 'react-redux'

const priorityColorMap = {
    low: 'success',
    medium: 'warning',
    high: 'secondary',
    urgent: 'danger',
} as any

const TaskCard = ({userId,  task } : any) => {
    const userdata = useSelector((state: any) => state.auth.user?.data)
    

    const CompletionStatuColor = (status: string) => {
        switch (status) {
            case 'pending':
                return 'warning'
            case 'in_progress':
                return 'secondary'
            case 'completed':
                return 'success'
        }
    }

    const OverDueBadge = (date : any) => {
        const now = new Date();
        const dueDate = new Date(date);
        const timeDiff = dueDate.getTime() - now.getTime();
        const dayDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

        return (
            <Chip size="sm" variant="flat" color={dayDiff < 0 ? "danger" : "default"} className="capitalize font-bold rounded-lg">
                {dayDiff < 0 ? `Overdue by ${-dayDiff} days` : `Due in ${dayDiff} days`}
            </Chip>
        )
    }
    
    return (
        <>
            <Card as={Link} href={`/task/${task?._id}`} key={task._id} className="shadow-sm border  border-default-200 rounded-2xl p-4">
                <div className="flex justify-between items-center mb-2">
                    <div>
                        <h3 className="font-semibold text-2xl">{task.title}</h3>
                        <pre className="text-sm text-default-700 font-sans line-clamp-2">{task.description}</pre>
                    </div>
                    <Chip color={priorityColorMap[task?.priority]} className="rounded-lg" size="sm" variant="solid">
                        {task?.priority}
                    </Chip>
                </div>

                <div className="flex justify-between">
                    {/* Per-user controls (only show for current user and when task not completed) */}
                    <div className="flex gap-2 items-center">
                        {task.assignedToInfo?.map((assignee: any) => {
                            const isMe = String(assignee.user_id) === String(userId || userdata?.id || userdata?._id)
                            if (!isMe) return null
                            const status = assignee.status || 'pending'
                            return (
                                <div key={assignee.user_id} className="flex items-center gap-2">
                                    <Chip size="sm" variant="flat"  color={CompletionStatuColor(status)} className="capitalize rounded-lg">{status.replace('_', ' ')}</Chip>
                                </div>
                            )
                        })}
                    </div>
                </div>
                <div className="flex justify-between items-end">
                    {task?.dueDate ? <div className="text-sm my-2 space-y-3">
                        {OverDueBadge(task.dueDate)}
                        <p className="font-medium text-xs">Due Date {dayjs(task?.dueDate).format("DD MMM YYYY h:mm A")}</p>
                    </div>
                    : <div></div>
                    }
                    {userdata?.activerole == 'admin' && (
                        <div className="">
                            {/* <h4 className="font-medium mb-1">Assignees</h4> */}
                            <AvatarGroup size="sm">
                                {task?.assignedToInfo?.map((a: any) => (
                                    <Tooltip key={a?.user_id} content={a?.name}>
                                        <Avatar name={a?.name} className="mb-1 h-7 w-7 text-xs" color='primary' />
                                    </Tooltip>
                                ))}
                            </AvatarGroup>
                        </div>
                    )}
                </div>

            </Card>
        </>
    )
}

export default TaskCard