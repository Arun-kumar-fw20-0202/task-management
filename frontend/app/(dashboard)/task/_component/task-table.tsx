import React from "react"
import {
    Table,
    TableHeader,
    TableColumn,
    TableBody,
    TableRow,
    TableCell,
} from "@heroui/table"
import { User } from "@heroui/user"
import { Chip } from "@heroui/chip"
import { Tooltip } from "@heroui/tooltip"
import { useDeleteTask, useFetchTasks } from '@/libs/mutation/task/task-mutation'
import { DeleteIcon, EditIcon, EyeIcon } from "@/components/icons"
import dayjs from "dayjs"
import { Input } from "@heroui/input"
import { Button } from "@heroui/button"
import { PlusIcon } from "lucide-react"
import { useSelector } from "react-redux"
import Link from "next/link"

export const columns = [
    { name: "Task NAME", uid: "name" },
    { name: "PRIORITY", uid: "priority" },
    { name: "STATUS", uid: "status" },
    { name: "DUE", uid: "due" },
    { name: "ASSIGNEES", uid: "assignees" },
    { name: "ATTACHMENTS", uid: "attachments" },
    { name: "ACTIONS", uid: "actions" },
]

const fmtDate = (d : any) => {
    if (!d) return "-"
    try {
        return dayjs(d).format("DD MMM, YYYY h:mm A")
    } catch (e) {
        return String(d)
    }
}


const statusColorMap = {
    todo: "warning",
    in_progress: "info",
    completed: "success",
} as any

export default function TaskTable({ onEdit, onCreate } : any) {
    const { mutateAsync: DeleteTaskFn, isPending: deletingTask } = useDeleteTask()
    const userdata = useSelector((state: any) => state.auth.user?.data)
    const { data: rawData, isLoading, isError } = useFetchTasks({ limit: 50, fields: "title, description,categoryId,assignedTo,priority,status,dueDate,attachments,assignedToInfo,reminder" }) as any
    const tasks = rawData?.data ?? rawData ?? []

    const PriorityColor = {
        low: 'success',
        medium: 'warning',
        high: 'primary',
        urgent: 'danger',
    } as any

    const HandleDeleteTask = async (taskId : string) => {
        if (deletingTask) return
        const confirmDelete = confirm("Are you sure you want to delete this task?")
        if (!confirmDelete) return
        try {
            await DeleteTaskFn(taskId)
        } catch (err) {
            console.error('Delete task failed', err)
        }
    }
    

    const renderCell = React.useCallback((task : any, columnKey : any) => {
        switch (columnKey) {
            case "name":
                return (
                    <>
                        <h1 className="font-medium text-base">{task.title}</h1>
                        <p className="text-sm text-default-500 line-clamp-1">{task.description.substring(0,40)}</p>
                    </>
                )

            case "priority":
                return (
                    <div>
                        <Chip className="capitalize border-none" size="sm" variant="dot" color={PriorityColor[task.priority] || 'default'}>
                            {task.priority}
                        </Chip>
                    </div>
                )

            case "status":
                return (
                    <Chip className="capitalize border-none" color={statusColorMap[task.status] || "neutral"} size="sm" variant="dot">
                        {task.status}
                    </Chip>
                )

            case "due":
                return (
                    <div className="flex flex-col text-nowrap">
                        <span className="text-sm">{fmtDate(task.dueDate)}</span>
                        {task.reminder?.is_enabled && <span className="text-tiny text-default-400">Reminder: {fmtDate(task.reminder.reminder_date)}</span>}
                    </div>
                )

            case "assignees":
                return (
                    <div className="flex flex-wrap gap-2">
                        {task?.assignedTo?.length}
                    </div>
                )

            case "attachments":
                return <span>{(task.attachments || []).length}</span>

                    case "actions":
                        return (
                            <div className="relative flex items-center gap-2">
                                <Tooltip content="Details">
                                    <Button color="primary" isIconOnly size='sm' as={Link} href={`/task/${task?._id}`}><EyeIcon /></Button>
                                </Tooltip>
                                <Tooltip content="Edit task">
                                    <Button color="default" isIconOnly size='sm' onPress={() => onEdit && onEdit(task)}><EditIcon /></Button>
                                </Tooltip>
                                <Tooltip color="danger" content="Delete task">
                                    <Button color="danger" isIconOnly size='sm' onPress={() => HandleDeleteTask(task?._id)}><DeleteIcon /></Button>
                                </Tooltip>
                            </div>
                        )

            default:
                return task[columnKey]
        }
    }, [])


    const TopContent = () => {
        return (
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="font-semibold text-lg">Tasks</h1>
                    <p className="text-sm text-default-500">Manage your tasks here</p>
                </div>
                <div className='flex justify-between gap-2 items-center'>
                    <Input placeholder="Search tasks..." aria-label="Search tasks" />
                    {userdata?.activerole !== 'employee' && (
                        <Button size='sm' isIconOnly color="primary" onPress={onCreate}>
                            <PlusIcon />
                        </Button>
                    )}
                </div>
            </div>
        )
    }
    
    return (
        <div className="p-4">
            <Table 
                classNames={{
                    th: "bg-primary text-white",
                    td: "border-b border-default-200 border-r",
                }}
            aria-label="Tasks table with custom cells" topContent={<TopContent />}>
                <TableHeader columns={columns}>
                    {(column) => (
                        <TableColumn key={column.uid} align={column.uid === "actions" ? "center" : "start"}>
                            {column.name}
                        </TableColumn>
                    )}
                </TableHeader>

                <TableBody items={tasks || []}>
                    {(item : any) => (
                        <TableRow key={item?._id || item?.id}>
                            {(columnKey) => <TableCell>{renderCell(item, columnKey)}</TableCell>}
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    )
}