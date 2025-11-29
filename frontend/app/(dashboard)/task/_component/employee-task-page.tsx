'use client'
import React, { useMemo, useState } from 'react'
import { useFetchTasks, useFetchTaskSummary } from '@/libs/mutation/task/task-mutation'
import { Card } from '@heroui/card'
import { Chip } from '@heroui/chip'
import TaskFilters from './task-filters'
import TaskCard from './task-card'
import { ListChecks, Search, RefreshCw, Plus, Filter } from 'lucide-react'
import { Input } from '@heroui/input'
import DynamicModal from '@/components/dynamic-modal'
import { Button } from '@heroui/button'
import { Slider } from '@heroui/slider'
import { Tooltip } from '@heroui/tooltip'

const EmployeeTaskPage: React.FC = () => {
    const [filters, setFilters] = useState<any>({ limit: 50 })
    const { data: rawData, isLoading: fetchingTasks } = useFetchTasks(filters) as any
    // fetch summary for the current filters (used to render KPI & breakdown)
    const { data: summaryData, isLoading: fetchingSummary, refetch: refetchSummary } = useFetchTaskSummary() as any
    const tasks = rawData?.data ?? rawData ?? []

    const updateFilter = (patch: any) => setFilters((prev: any) => ({ ...prev, ...patch }))

    return (
        <div className="relative">
            {/* Hero header: title, description, quick actions & stats */}
            <Card className="box p-6 rounded-none z-50 shadow-none border-b border-default-200">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div>
                            <h1 className="md:text-lg text-lg font-semibold text-default-700">My Tasks</h1>
                            <p className="text-sm text-default-500">Manage and track your assigned tasks efficiently.</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 w-full md:w-auto">
                        <Button
                            type="button"
                            onPress={() => updateFilter({})}
                            title="Refresh"
                        >
                            <RefreshCw className="h-4 w-4" /> Refresh
                        </Button>
                    </div>
                </div>
            </Card>

            <div className="p-6 space-y-6">
                {/* Summary strip: KPIs + breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="lg:col-span-2 p-4 shadow-sm border border-default-200">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-semibold">Overview</h3>
                                <p className="text-sm text-default-500">A quick glance at your assigned tasks and progress.</p>
                            </div>
                        </div>

                        {/* Priority breakdown */}
                        <div className="mt-4">
                            <h4 className="text-sm font-medium text-default-700 mb-2">Priority Breakdown</h4>
                            {fetchingSummary ? (
                                <SummarySkeleton />
                            ) : (

                                <div className="space-y-3">
                                    {(summaryData?.data?.tasks_by_priority || []).map((p: any) => {
                                        const total = summaryData?.data?.total_assigned || 0
                                        const pct = total ? Math.round((p.count / total) * 100) : 0
                                        const color = p._id === 'urgent' ? 'danger' : p._id === 'high' ? 'primary' : p._id === 'medium' ? 'warning' : 'success'
                                        return (
                                            <div key={p._id} className="flex items-center gap-3">
                                                <Slider 
                                                    step={1}
                                                    hideThumb
                                                    value={pct}
                                                    color={color}
                                                    startContent={<span className="text-sm capitalize">{p._id}</span>}
                                                    endContent={<p className="text-sm font-medium text-default-700">{pct}%</p>}
                                                />
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    </Card>
                    <div>
                        {fetchingSummary ? (
                            <SummarySkeletonByStatus />
                        ) : (
                            <Card className="p-4 shadow-sm border border-default-200">
                                <h4 className="text-sm font-semibold">By Status</h4>
                                <div className="space-y-2 mt-5">
                                    <div className="flex justify-between items-center">
                                        <p className="text-sm text-default-500">Overdue</p>
                                        <p className="text-sm font-semibold text-red-600">{summaryData?.data?.overdue ?? 0}</p>
                                    </div>
                                    <div className="flex justify-between items-center gap-3">
                                        <p className="text-sm text-default-500">Total Assigned</p>
                                        <p className="text-sm font-bold">{summaryData?.data?.total_assigned ?? 0}</p>
                                    </div>
                                    <div className="flex justify-between items-center gap-3">
                                        <p className="text-sm text-default-500">Completed</p>
                                        <p className="text-sm font-bold text-green-600">{summaryData?.data?.total_completed ?? 0}</p>
                                    </div>
                                    <div className="flex justify-between items-center gap-3">
                                        <p className="text-sm text-default-500">In Progress</p>
                                        <p className="text-sm font-bold text-primary-600">{summaryData?.data?.in_progress ?? 0}</p>
                                    </div>
                                    <div className="flex justify-between items-center gap-3">
                                        <p className="text-sm text-default-500">Pending</p>
                                        <p className="text-sm font-bold text-amber-600">{summaryData?.data?.pending ?? 0}</p>
                                    </div>
                                </div>
                            </Card>
                        )}
                    </div>
                </div>
                {/* Top controls: filters toggle + filter panel */}
                <div className="flex flex-col justify-between md:flex-row md:items-center gap-4">
                    <div className="flex justify-between items-center gap-3 w-full md:w-auto">
                        <Button type="button" color='warning' size='sm' variant='shadow' onPress={() => updateFilter({ showFilters: !(filters.showFilters) })}>
                            <Filter className="h-4 w-4" /> Filters
                        </Button>

                        <div className="space-x-4 text-sm text-default-500 ml-auto md:ml-0">
                            Showing <strong className="text-default-700"> {rawData?.meta?.total} </strong> results
                        </div>
                    </div>
                    <div>
                        <Input startContent={<Search className="h-4 w-4 text-default-400" />} aria-label="Search tasks" value={filters.search ?? ''} onChange={(e) => updateFilter({ search: e.target.value, page: 1 })} placeholder="Search by title, project, or ID..."/>
                    </div>

                    {/* Filters column (toggleable) */}
                    <DynamicModal title='Filters' isOpen={filters.showFilters} onOpenChange={() => updateFilter({ showFilters: false })} footerContent={<Button color='danger' variant='flat' onPress={() => updateFilter({ showFilters: false })}>Close</Button>}>
                        <TaskFilters filter={filters} setFilter={setFilters} />
                    </DynamicModal>
                </div>

                {/* Tasks list */}
                    
                <main className="grid grid-cols-1 gap-4">
                    {fetchingTasks ? (
                        Array.from({ length: 5 }).map((_, i) => <TaskSkeleton key={i} />)
                    ) : tasks?.length <= 0 ? (
                        <div className="h-[60vh] border rounded-2xl flex justify-center items-center flex-col text-center text-default-300 py-10 bg-white">
                            <ListChecks className="text-default-400 h-14 w-14 mb-4" />
                            <h2 className="text-2xl text-default-600 font-semibold">No tasks found</h2>
                            <p className="text-sm text-default-400 mt-2 max-w-md">
                                We couldn't find any tasks that match your filters. Try clearing filters or creating a new task.
                            </p>

                            <div className="mt-5 flex gap-3">
                                <button
                                    onClick={() => setFilters({})}
                                    className="px-4 py-2 rounded-lg border border-default-200 bg-white text-sm"
                                >
                                    Clear filters
                                </button>
                                <button
                                    onClick={() => updateFilter({ showCreateModal: true })}
                                    className="px-4 py-2 rounded-lg bg-primary-600 text-white text-sm"
                                >
                                    Create Task
                                </button>
                            </div>
                        </div>
                    ) : (
                        tasks.map((task: any) => <TaskCard task={task} key={task._id ?? task.id} />)
                    )}
                </main>
            </div>
        </div>
    )
}

export default EmployeeTaskPage

// Skeleton that mirrors TaskCard layout & responsive sizing
export const TaskSkeleton = () => {
    return (
        <Card className="animate-pulse shadow-sm border border-default-200 rounded-2xl p-4">
            <div className="flex flex-col md:flex-row md:justify-between gap-4">
                <div className="flex-1 space-y-3">
                    <div className="h-6 w-3/4 bg-default-200 rounded-lg"></div>
                    <div className="h-4 w-full bg-default-200 rounded-lg"></div>
                    <div className="h-4 w-5/6 bg-default-200 rounded-lg"></div>

                    <div className="mt-3 flex gap-2 items-center">
                        <div className="h-7 w-20 bg-default-200 rounded-lg"></div>
                        <div className="h-7 w-16 bg-default-200 rounded-lg"></div>
                    </div>
                </div>

                <div className="flex items-start md:items-center md:justify-end md:w-40 space-y-2">
                    <div className="h-7 w-28 bg-default-200 rounded-lg"></div>
                    <div className="h-7 w-20 bg-default-200 rounded-lg"></div>
                </div>
            </div>

            <div className="flex justify-between items-center mt-4">
                <div className="flex gap-2 items-center">
                    <div className="h-6 w-20 bg-default-200 rounded-lg"></div>
                    <div className="h-6 w-16 bg-default-200 rounded-lg"></div>
                </div>

                <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-full bg-default-200"></div>
                    <div className="h-7 w-7 rounded-full bg-default-200"></div>
                    <div className="h-7 w-7 rounded-full bg-default-200"></div>
                </div>
            </div>
        </Card>
    )
}


export const SummarySkeleton = () => {
    return (
        <Card className="animate-pulse p-4 shadow-sm border border-default-200">
            <div className="h-6 w-1/3 bg-default-200 rounded-lg mb-4"></div>
            <div className="space-y-3">
                <div className="h-4 w-full bg-default-200 rounded-lg"></div>
                <div className="h-4 w-5/6 bg-default-200 rounded-lg"></div>
                <div className="h-4 w-2/3 bg-default-200 rounded-lg"></div>
            </div>
        </Card>
    )
}


export const SummarySkeletonByStatus = () => {
    return (
        <Card className="animate-pulse p-4 shadow-sm border border-default-200">
            <div className="h-6 w-1/3 bg-default-200 rounded-lg mb-4"></div>
            <div className="space-y-3">
                <div className="h-4 w-full bg-default-200 rounded-lg"></div>
                <div className="h-4 w-5/6 bg-default-200 rounded-lg"></div>
                <div className="h-4 w-2/3 bg-default-200 rounded-lg"></div>
                <div className="h-4 w-5/6 bg-default-200 rounded-lg"></div>
                <div className="h-4 w-3/3 bg-default-200 rounded-lg"></div>
            </div>
        </Card>
    )
}