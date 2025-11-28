 'use client'
import React, { useState } from 'react'
import { useFetchTasks, useFetchTaskSummary } from '@/libs/mutation/task/task-mutation'
import { Card } from '@heroui/card'
import { Chip } from '@heroui/chip'
import {CircularProgress} from "@heroui/progress"
import TaskFilters from './task-filters'
import TaskCard from './task-card'



const EmployeeTaskPage: React.FC = () => {
    const [filters, setFilters] = useState({});
    const { data: summaryData } = useFetchTaskSummary() as any
    const { data: rawData } = useFetchTasks({ ...filters, limit: 50 }) as any
    const tasks = rawData?.data ?? rawData ?? []
   



    return (
        <div className='relative'>
            <Card className="box sticky top-0 p-4 rounded-none z-90 shadow-none border-b border-default-200">
                <h2 className="text-2xl font-semibold mb-4">My Tasks</h2>
            </Card>
            <div className="p-4 shadow-none grid grid-cols-3 gap-2">
                <div className="gap-4 col-span-2 flex flex-col">
                    <TaskFilters filter={filters} setFilter={setFilters} />
                    {tasks.map((task: any) => (
                        <TaskCard task={task} key={task._id} />
                    ))}
                </div>
                <div className='relative'>
                    <div className="sticky top-12 flex flex-col gap-4">
                        <Card className="p-6 flex justify-center items-center shadow-lg border border-default-200 rounded-lg">
                            <CircularProgress
                                classNames={{
                                    svg: "w-50 h-50 drop-shadow-md",
                                    indicator: "stroke-primary",
                                    track: "stroke-primary/5",
                                    value: "text-3xl font-semibold text-black",
                                }}
                                showValueLabel={true}
                                strokeWidth={4}
                                value={summaryData?.data?.total_assigned ? (summaryData?.data?.total_completed / summaryData?.data?.total_assigned) * 100 : 0} 
                            />
                            <p className="mt-4 text-center text-sm">Overall Task Completion Rate</p>
                            <Chip color='primary' variant='flat' className="font-bold mt-1 rounded-lg">{summaryData?.data?.total_assigned ? `${((summaryData?.data?.total_completed / summaryData?.data?.total_assigned) * 100).toFixed(2)}%` : '0%'}</Chip>
                        </Card>
                        <Card className='p-3 rounded-lg shadow-lg border border-default-200'>
                            <div className="text-center">
                                <h1 className="text-lg font-medium">Task Completion</h1>
                                <div className="flex justify-center flex-wrap gap-2">
                                    <Chip variant='dot' color='primary' className="rounded-lg border-default-100 text-sm">Total Assigned: {summaryData?.data?.total_assigned || 0}</Chip>
                                    <Chip variant='dot' color='success' className="rounded-lg border-default-100 text-sm">Total Completed: {summaryData?.data?.total_completed || 0}</Chip>
                                    <Chip variant='dot' color='secondary' className="rounded-lg border-default-100 text-sm">In Progress: {summaryData?.data?.in_progress || 0}</Chip>
                                    <Chip variant='dot' color='danger' className="rounded-lg border-default-100 text-sm">Overdue: {summaryData?.data?.overdue || 0}</Chip>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default EmployeeTaskPage