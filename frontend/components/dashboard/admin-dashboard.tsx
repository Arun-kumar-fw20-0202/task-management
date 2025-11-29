'use client'
import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { siteConfig } from '@/config/site'
import { title, subtitle } from '../primitives'
import { Snippet } from '@heroui/snippet'
import { Code } from '@heroui/code'
import { ListChecks, PlusCircle, Search, Trash2, Edit2, CheckCircle, Clock } from 'lucide-react'
import { Button } from '@heroui/button'
import { Chip } from '@heroui/chip'
import { useFetchTaskSummary } from '@/libs/mutation/task/task-mutation'
import { Slider } from '@heroui/slider'
import { Card } from '@heroui/card'
import { SummarySkeleton } from '@/app/(dashboard)/task/_component/employee-task-page'

type Priority = 'Low' | 'Medium' | 'High'
type Status = 'Pending' | 'In Progress' | 'Completed'

type Task = {
    id: string
    title: string
    description?: string
    assignee?: string
    dueDate?: string // ISO
    priority: Priority
    status: Status
}

const AdminDashboard: React.FC = () => {
    const { data: summaryData, isLoading: fetching } = useFetchTaskSummary() as any
    const s = summaryData?.data ?? summaryData ?? {}

    const totalCreated = s.created_by_admin ?? 0
    const totalAssigned = s.assigned_by_admin ?? 0
    const totalCompleted = s.total_completed ?? 0
    const totalRemaining = s.total_remaining ?? 0
    const overdue = s.overdue ?? 0
    const priorities = s.tasks_by_priority ?? []
    const statuses = s.tasks_by_status ?? []

    const priorityColor = (p: string) => {
        switch ((p || '').toLowerCase()) {
            case 'urgent': return 'danger'
            case 'high': return 'primary'
            case 'medium': return 'warning'
            case 'low': return 'success'
            default: return 'bg-default-300'
        }
    }

    return (
        <section className="max-w-7xl min-h-screen mx-auto p-6 flex flex-col justify-between">
            <div>
                <header className="mb-6">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                        <div>
                            <h1 className={title({color: 'primary'}) + ' text-3xl'}>Dashboard</h1>
                            <p className={subtitle({ class: 'mt-2' }) + ' max-w-2xl'}>
                                Centralized view of tasks you created and assigned — quick KPIs, priority distribution and status breakdown to help you act fast.
                            </p>
                            <div className="mt-3 text-sm text-default-500">
                                Monitor your team's workload and identify bottlenecks. Use the insights below to prioritize and delegate effectively.
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <Link href="/task" className="text-sm underline">Tasks</Link>
                        </div>
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                            {fetching ? (
                                Array.from({length:4}).map((_,i)=> (
                                    <SummarySkeleton key={i} />
                                ))
                            ) : (
                                <>
                                    <Card className="p-4 justify-between gap-2 rounded-lg border border-default-200 shadow-sm">
                                        <div className="text-xs text-default-500">Created</div>
                                        <div className="text-2xl font-bold">{totalCreated}</div>
                                        <div className="text-sm text-default-500">Tasks you created</div>
                                    </Card>
                                    <Card className="p-4 justify-between gap-2 rounded-lg border border-default-200 shadow-sm">
                                        <div className="text-xs text-default-500">Assigned</div>
                                        <div className="text-2xl font-bold">{totalAssigned}</div>
                                        <div className="text-sm text-default-500">Total assignees across your tasks</div>
                                    </Card>
                                    <Card className="p-4 justify-between gap-2 rounded-lg border border-default-200 shadow-sm">
                                        <div className="text-xs text-default-500">Completed</div>
                                        <div className="text-2xl font-bold text-green-600">{totalCompleted}</div>
                                        <div className="text-sm text-default-500">Finished tasks</div>
                                    </Card>
                                    <Card className="p-4 justify-between gap-2 rounded-lg border border-default-200 shadow-sm">
                                        <div className="text-xs text-default-500">Remaining</div>
                                        <div className="text-2xl font-bold text-amber-600">{totalRemaining}</div>
                                        <div className="text-sm text-default-500">Pending or todo</div>
                                    </Card>
                                </>
                            )}
                        </div>

                        <Card className="border border-default-200 rounded-lg p-4 shadow-sm">
                            <h3 className="text-lg font-semibold mb-3">Priority distribution</h3>
                            {fetching ? (
                                <div className="space-y-2">
                                    {Array.from({length:3}).map((_,i)=> <div key={i} className="h-3 bg-default-100 rounded animate-pulse" />)}
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {priorities.map((p: any) => {
                                        const total = priorities.reduce((acc: number, cur: any) => acc + (cur.count || 0), 0) || 1
                                        const pct = Math.round((p.count / total) * 100)
                                        const color = priorityColor(p._id) as any
                                        return (
                                            <div key={p._id} className="flex items-center gap-3">
                                                <Slider hideThumb value={pct} color={color}
                                                    startContent={<span className="text-sm capitalize">{p._id}</span>}
                                                    endContent={<p className="text-sm font-medium text-default-700">{pct}%</p>}
                                                />
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </Card>
                    </div>

                    <aside className="space-y-4">
                        <Card className="border border-default-200 rounded-lg p-4 shadow-sm">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-sm text-default-500">Overview</div>
                                    <div className="text-2xl font-bold">{totalCreated} / {totalAssigned}</div>
                                </div>
                                <div className="text-right">
                                    <div className="text-xs text-default-500">Overdue</div>
                                    <div className="text-lg font-semibold text-danger">{overdue}</div>
                                </div>
                            </div>

                            <div className="mt-4">
                                <h4 className="text-sm font-medium">Status</h4>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {fetching ? (
                                        Array.from({length:2}).map((_,i)=> <div key={i} className="h-6 w-20 bg-default-100 rounded animate-pulse" />)
                                    ) : (
                                        statuses.map((st: any) => (
                                            <Chip key={st._id} variant="dot" color={st?._id == 'todo' ? 'warning' : 'success'} className="capitalize">{st._id} • {st.count}</Chip>
                                        ))
                                    )}
                                </div>
                            </div>
                        </Card>
                    </aside>
                </div>
            </div>

            <footer className="mt-8 text-center text-sm text-default-500">
                Built with heart — manage tasks efficiently.
            </footer>
        </section>
    )
}

export default AdminDashboard