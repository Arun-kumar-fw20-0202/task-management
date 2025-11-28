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
import { useFetchTasks } from '@/libs/mutation/task/task-mutation'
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

const fmtDate = (d) => {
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
    done: "success",
}

export default function TaskTable({ onEdit, onCreate } : any) {
    const userdata = useSelector((state: any) => state.auth.user?.data)
    const { data: rawData, isLoading, isError } = useFetchTasks({ limit: 50, fields: "title, description,categoryId,assignedTo,priority,status,dueDate,attachments,assignedToInfo" }) as any
    const tasks = rawData?.data ?? rawData ?? []

    const renderCell = React.useCallback((task, columnKey) => {
        switch (columnKey) {
            case "name":
                return (
                    <User
                        avatarProps={{ src: undefined, radius: "lg" }}
                        description={task.description}
                        name={task.title}
                    />
                )

            case "priority":
                return (
                    <div>
                        <Chip className="capitalize" size="sm" variant="flat">
                            {task.priority}
                        </Chip>
                    </div>
                )

            case "status":
                return (
                    <Chip className="capitalize" color={statusColorMap[task.status] || "neutral"} size="sm" variant="flat">
                        {task.status}
                    </Chip>
                )

            case "due":
                return (
                    <div className="flex flex-col">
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
                                    <Button isIconOnly size='sm' as={Link} href={`/task/${task?._id}`}><EyeIcon /></Button>
                                </Tooltip>
                                <Tooltip content="Edit task">
                                    <span onClick={() => onEdit && onEdit(task)} className="text-lg text-default-400 cursor-pointer active:opacity-50"><EditIcon /></span>
                                </Tooltip>
                                <Tooltip color="danger" content="Delete task">
                                    <span className="text-lg text-danger cursor-pointer active:opacity-50"><DeleteIcon /></span>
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
                <h1 className="font-semibold text-lg">Tasks</h1>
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
            <Table aria-label="Tasks table with custom cells" isStriped topContent={<TopContent />}>
                <TableHeader columns={columns}>
                    {(column) => (
                        <TableColumn key={column.uid} align={column.uid === "actions" ? "center" : "start"}>
                            {column.name}
                        </TableColumn>
                    )}
                </TableHeader>

                <TableBody items={tasks}>
                    {(item) => (
                        <TableRow key={item._id || item.id}>
                            {(columnKey) => <TableCell>{renderCell(item, columnKey)}</TableCell>}
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    )
}