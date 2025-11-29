import { TaskSkeleton } from '@/app/(dashboard)/task/_component/employee-task-page';
import TaskCard from '@/app/(dashboard)/task/_component/task-card';
import { useFetchTasks, useFetchTaskSummary } from '@/libs/mutation/task/task-mutation';
import { Card } from '@heroui/card';
import { Chip } from '@heroui/chip';
import { CircularProgress } from '@heroui/progress';
import { ListChecks, Calendar, RefreshCw } from 'lucide-react';
import React from 'react'
import { title } from '../primitives';
import { Button } from '@heroui/button';

const EmployeeDashboard = () => {
    const [filter] = React.useState({
        // from , start of the day and to will be end of the day
        from: new Date(new Date().setHours(0, 0, 0, 0)),
        to: new Date(new Date().setHours(23, 59, 59, 999))
    });

    const { data: tasksData, isLoading: fetchingTasks } = useFetchTasks({ ...filter, limit: 50 }) as any;
    const tasks = tasksData?.data ?? tasksData ?? [];
    const { data: summaryData } = useFetchTaskSummary() as any;
    const { data: todaysSummary, isLoading: fetchingSummary, refetch: refetchSummary } = useFetchTaskSummary(filter) as any;

    const summary = todaysSummary?.data ?? todaysSummary ?? {
        total_assigned: 0,
        total_completed: 0,
        in_progress: 0,
        pending: 0,
        overdue: 0,
        tasks_by_priority: [],
        tasks_by_status: []
    }

    const totalAssigned = summary.total_assigned ?? 0;
    const totalCompleted = summary.total_completed ?? 0;
    const completionRate = totalAssigned > 0 ? Math.min(100, (totalCompleted / totalAssigned) * 100) : 0;

    const formatDate = (d: Date) =>
        d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

    // helper for priority color
    const priorityColor = (p: string) => {
        switch ((p || '').toLowerCase()) {
            case 'urgent': return 'bg-red-600'
            case 'high': return 'bg-red-500'
            case 'medium': return 'bg-yellow-400'
            case 'low': return 'bg-green-400'
            default: return 'bg-default-300'
        }
    }

    return (
        <div className="max-w-7xl mx-auto p-6">
            {/* Hero header */}
            <header className="mb-8">
                <div className="rounded-2xl p-6 shadow-md border border-default-200">
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-4">
                                <div className="flex-none h-16 w-16 rounded-xl bg-gradient-to-br from-primary-600 to-indigo-600 flex items-center justify-center text-white shadow-lg">
                                    <ListChecks className="h-7 w-7" />
                                </div>
                                <div className="min-w-0">
                                    <h1 className={`${title({ color: "primary" })} text-3xl font-extrabold leading-tight text-default-900`}>Employee Dashboard</h1>
                                    <p className="mt-1 text-sm text-default-500 max-w-2xl">A clean, focused view of your daily workload — tasks assigned to you, progress metrics, and quick filters to help you prioritize work.</p>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="text-right">
                                <p className="text-sm text-default-500">Date Range</p>
                                <p className="text-sm font-medium">{formatDate(filter.from)} — {formatDate(filter.to)}</p>
                            </div>
                            <Button size='sm' color='primary' onPress={() => refetchSummary()}>
                                <RefreshCw size={16} />
                                Refresh
                            </Button>
                        </div>
                    </div>

                    {/* KPI row */}
                    <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <Card className="p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-default-500">Assigned</p>
                                    <p className="text-2xl font-bold text-default-900">{totalAssigned}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-default-500">Completion</p>
                                    <p className="text-lg font-semibold text-primary-600">{completionRate.toFixed(0)}%</p>
                                </div>
                            </div>
                        </Card>

                        <Card className="p-4">
                            <p className="text-xs text-default-500">Completed</p>
                            <div className="mt-2 flex items-center justify-between">
                                <div className="text-2xl font-bold text-green-600">{totalCompleted}</div>
                                <div className="text-xs text-default-500">{summary.in_progress ?? 0} in progress</div>
                            </div>
                        </Card>

                        <Card className="p-4">
                            <p className="text-xs text-default-500">Pending</p>
                            <div className="mt-2 flex items-center justify-between">
                                <div className="text-2xl font-bold text-amber-600">{summary.pending ?? 0}</div>
                                <div className="text-xs text-default-500">{summary.overdue ?? 0} overdue</div>
                            </div>
                        </Card>

                        {/* <Card className="p-4">
                            <p className="text-xs text-default-500">Quick Actions</p>
                            <div className="mt-3 flex gap-2">
                                <Button size='sm' color='primary' variant='flat'>Create Task</Button>
                                <Button size='sm' color='warning' variant='flat'>Filters</Button>
                            </div>
                        </Card> */}
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left: Tasks list */}
                <div className="lg:col-span-2 space-y-4">
                    <Card className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-semibold">Today's Tasks</h3>
                                <p className="text-sm text-default-500">Tasks assigned to you for the selected date range</p>
                            </div>
                            <div className="text-sm text-default-500">Showing <strong className="text-default-900">{Array.isArray(tasks) ? tasks.length : (tasksData?.data?.length ?? 0)}</strong> tasks</div>
                        </div>
                    </Card>

                    <div className="space-y-3">
                        {fetchingTasks ? (
                            Array.from({ length: 5 }).map((_, i) => <TaskSkeleton key={i} />)
                        ) : Array.isArray(tasks) && tasks.length === 0 ? (
                            <div className="h-48 flex flex-col items-center justify-center text-center p-8 rounded-lg border border-default-200 bg-default-50">
                                <ListChecks className="text-default-400" size={48} />
                                <h3 className="text-xl font-semibold text-default-900 mt-4">No tasks for today</h3>
                                <p className="mt-2 text-sm text-default-500 max-w-md">You currently have no tasks assigned for this date range.</p>
                            </div>
                        ) : (
                            (Array.isArray(tasks) ? tasks : (tasksData?.data ?? [])).map((task: any) => (
                                <TaskCard task={task} key={task._id ?? task.id} />
                            ))
                        )}
                    </div>
                </div>

                {/* Right: Summary / breakdown */}
                <aside className="space-y-4">
                    <Card className="p-4">
                        <h4 className="text-sm font-semibold text-default-700">Overview</h4>
                        <div className="mt-3">
                            <div className="flex items-center gap-3">
                                <CircularProgress
                                    classNames={{
                                        svg: "w-36 h-36 drop-shadow-md",
                                        indicator: "dark:stroke-white stroke-primary",
                                        track: "dark:stroke-white/10 stroke-primary/10",
                                        value: "text-2xl font-semibold",
                                    }}
                                    showValueLabel={true}
                                    strokeWidth={4}
                                    value={completionRate}
                                />
                                {/* <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary-600 to-indigo-600 flex items-center justify-center text-white shadow">
                                    <p className="font-bold text-lg">{Math.round(completionRate)}%</p>
                                </div> */}
                                <div>
                                    <p className="text-sm text-default-500">Completion Rate</p>
                                    <p className="text-lg font-semibold">{completionRate.toFixed(1)}%</p>
                                    <p className="text-xs text-default-500 mt-1">{totalCompleted} / {totalAssigned} tasks completed</p>
                                </div>
                            </div>
                        </div>
                    </Card>

                    <Card className="p-4">
                        <h4 className="text-sm font-semibold text-default-700">By Priority</h4>
                        <div className="mt-3 space-y-3">
                            {(summary.tasks_by_priority || []).map((p: any) => {
                                const pct = totalAssigned > 0 ? Math.round((p.count / totalAssigned) * 100) : 0
                                return (
                                    <div key={p._id} className="flex items-center gap-3">
                                        <div className={`h-3 w-3 rounded-full ${priorityColor(p._id)}`} />
                                        <div className="flex-1">
                                            <div className="flex justify-between text-sm">
                                                <span className="capitalize">{p._id}</span>
                                                <span className="font-medium">{p.count}</span>
                                            </div>
                                            <div className="w-full h-2 bg-default-100 rounded mt-1 overflow-hidden">
                                                <div className={`h-2 ${priorityColor(p._id)}`} style={{ width: `${pct}%` }} />
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </Card>

                    <Card className="p-4">
                        <h4 className="text-sm font-semibold text-default-700">By Status</h4>
                        <div className="mt-3 flex flex-wrap gap-2">
                            {(summary.tasks_by_status || []).map((s: any) => (
                                <Chip key={s._id} variant="dot" className="capitalize">{s._id} • {s.count}</Chip>
                            ))}
                        </div>
                    </Card>

                    <Card className="p-4">
                        <h4 className="text-sm font-semibold text-default-700">Tips & Next Steps</h4>
                        <ul className="mt-2 list-disc list-inside text-sm text-default-500 space-y-1">
                            <li>Focus on high-priority tasks first (see the priority breakdown).</li>
                            <li>Move tasks to In Progress when you start and mark complete when done to keep metrics accurate.</li>
                            <li>Use filters to narrow down tasks assigned to you.</li>
                        </ul>
                    </Card>
                </aside>
            </div>
        </div>
    )
}

export default EmployeeDashboard