"use client";
import React, { useMemo } from "react";
import { useParams } from "next/navigation";
import { useFetchUserById } from "@/libs/mutation/user/user-mutation";
import { Card } from "@heroui/card";
import { Slider } from "@heroui/slider"
import { useFetchTasks } from "@/libs/mutation/task/task-mutation";
import TaskCard from "../../task/_component/task-card";
import { Chip } from "@heroui/chip";
import TaskFilters from "../../task/_component/task-filters";
import { Calendar1 } from "lucide-react";
import { TaskSkeleton } from "../../task/_component/employee-task-page";
import dayjs from "dayjs";
import { Avatar } from "@heroui/avatar";

type User = {
  _id: string;
  name: string;
  email: string;
  role: string[];
  activerole?: string;
  phone?: string;
  orgNo?: string;
  owner?: boolean;
  status?: string;
  createdBy?: string;
  referredBy_count?: number;
  createdAt?: string;
  updatedAt?: string;
  last_login?: string;
};

type Summary = {
  total_task: number;
  total_completed: number;
  total_in_progress: number;
  total_pending: number;
  total_on_hold: number;
  overdue: number;
  dueSoon: number;
  createdLast30Days: number;
  byStatus?: Record<string, number>;
    byPriority?: Record<string, number>;
};

function formatDate(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString();
}

function initials(name = "") {
  return name
    .split(" ")
    .map((s) => s.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const Index: React.FC = () => {
    const params = useParams();
    const userId = (params as any)?.userId;

    const { data: singleUser, isLoading, isError } = useFetchUserById(userId, { enabled: Boolean(userId) }) as any;
    const [limit, setLimit] = React.useState(30);
    const [page, setPage] = React.useState(1);
    const [filter, setFilter] = React.useState({ assignedTo: userId });
    const { data: userTaskes, isLoading: fetchingtasks } = useFetchTasks({ ...filter, assignedTo: userId, limit: limit,page }) as any;

    // console.log();
    const userData: User | undefined = singleUser?.data?.user;
    const rawSummary = singleUser?.data?.summary;

    const normalizeSummaryFromBackend = (raw: any): Summary | undefined => {
        if (!raw) return undefined;
        const src = Array.isArray(raw) && raw.length > 0 ? raw[0] : raw;

        const getCount = (v: any) => {
            if (v === 0) return 0;
            if (!v) return 0;
            if (Array.isArray(v) && v.length > 0) {
                const f = v[0];
                if (f && typeof f.count !== 'undefined') return Number(f.count || 0);
                if (f && typeof f._id === 'number') return Number(f._id || 0);
            }
            if (typeof v === 'number') return v;
            return 0;
        };

        const arrToMap = (arr: any) => {
            if (!Array.isArray(arr)) return {};
            return arr.reduce((acc: Record<string, number>, cur: any) => {
                const k = cur && (cur._id || cur.status || cur.name);
                if (typeof k !== 'undefined') acc[String(k)] = Number(cur.count || 0);
                return acc;
            }, {});
        };

        return {
            total_task: getCount(src.total_assigned || src.total),
            total_completed: getCount(src.total_completed),
            total_in_progress: getCount(src.in_progress),
            total_pending: getCount(src.pending),
            total_on_hold: getCount(src.on_hold),
            overdue: getCount(src.overdue),
            dueSoon: getCount(src.dueSoon),
            createdLast30Days: getCount(src.createdLast30Days),
            byStatus: arrToMap(src.tasks_by_status || src.byStatus),
            byPriority: arrToMap(src.tasks_by_priority || src.tasks_by_priority),
        };
    };

    const summary: Summary | undefined = normalizeSummaryFromBackend(rawSummary);

  const completionPercent = useMemo(() => {
    if (!summary) return 0;
    const total = summary.total_task || 0;
    return total === 0 ? 0 : Math.round((summary.total_completed / total) * 100);
  }, [summary]);

  if (!userId) {
    return <div className="p-5">No user selected.</div>;
  }

  if (isLoading) {
    return <div className="p-5">Loading user...</div>;
  }

  if (isError) {
    return <div className="p-5">Failed to load user.</div>;
  }

  if (!userData) {
    return <div className="p-5">User not found.</div>;
  }

  const statusIsActive = userData?.status === "active";
  const statusIsInactive = userData?.status === "inactive";


    return (
        <div className="max-w-7xl mx-auto p-5 text-default-900">
            <div className="relative grid grid-cols-3 gap-6 mb-6">
                <main className="flex-1 md:col-span-2 col-span-3">
                    <Card className="rounded-2xl shadow-md border border-default-100 p-5">
                        <div className="flex md:flex-row flex-col md:items-start items-center gap-4 md:gap-6">
                            <div className="flex-shrink-0">
                                <Avatar className="h-23 w-23 text-3xl" color="primary" radius="full" name={userData?.name} />
                            </div>

                            <div className="flex-1 w-full">
                                <div className="flex md:flex-row flex-col md:items-center items-center md:text-start text-center justify-between gap-3">
                                    <div className="">
                                        <h1 className="text-2xl font-extrabold truncate">{userData?.name}</h1>
                                        <p className="text-sm text-default-500 truncate">{userData?.email} • {userData?.phone || '—'}</p>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Chip variant="flat" className="text-black dark:text-white rounded-lg text-xs">{userData?.activerole || (userData?.role && userData?.role.join(', '))}</Chip>
                                        <Chip size="sm" variant="dot" className="border-none rounded-lg text-xs" color={statusIsActive ? 'success' : statusIsInactive ? 'default' : 'warning'}>{userData?.status || 'unknown'}</Chip>
                                    </div>
                                </div>

                                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div className="text-sm text-default-600">
                                        <div className="text-xs">Last Login</div>
                                        <div className="font-medium">{dayjs(userData?.last_login).format("DD MMM YYYY hh:mm A")}</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4">
                            <TaskFilters filter={filter} setFilter={setFilter} />
                        </div>
                    </Card>

                    <div className="mt-6 space-y-4">
                        {/* Tasks area */}
                        <div>
                            <h2 className="text-lg font-semibold mb-3">Assigned Tasks</h2>

                            {fetchingtasks ? (
                                <div className="grid grid-cols-1 gap-3">
                                    {Array.from({ length: 4 }).map((_, i) => (
                                        <TaskSkeleton key={i} />
                                    ))}
                                </div>
                            ) : userTaskes?.data?.length <= 0 ? (
                                <div className="h-48 flex items-center justify-center rounded-lg border border-default-200 bg-default-50 text-default-500">
                                    <Calendar1 />
                                    <span className="ml-2">No tasks found.</span>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {userTaskes?.data?.map((task: any) => (
                                        <TaskCard task={task} key={task._id} userId={userId} />
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </main>

                <aside className="w-full md:col-span-1 col-span-3">
                    <div className="sticky top-6 space-y-4">
                        <Card className="p-4 shadow-sm border border-default-200">
                            <div className="flex items-center justify-between mb-3">
                                <div>
                                    <div className="text-sm text-default-500">Tasks summary</div>
                                    <div className="text-2xl font-bold">{summary?.total_task ?? 0}</div>
                                </div>
                                <div className="text-right">
                                    <div className="text-xs text-default-500">Completion</div>
                                    <div className="text-lg font-semibold text-primary-600">{completionPercent}%</div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 mb-3">
                                <div className="p-3 rounded-lg bg-success/20">
                                    <div className="text-xs">Completed</div>
                                    <div className="font-semibold text-xl">{summary?.total_completed ?? 0}</div>
                                </div>
                                <div className="p-3 rounded-lg bg-primary-50">
                                    <div className="text-xs">In Progress</div>
                                    <div className="font-semibold text-xl">{summary?.total_in_progress ?? 0}</div>
                                </div>
                                <div className="p-3 rounded-lg bg-warning-50">
                                    <div className="text-xs">Pending</div>
                                    <div className="font-semibold text-xl">{summary?.total_pending ?? 0}</div>
                                </div>
                                <div className="p-3 rounded-lg bg-danger-50">
                                    <div className="text-xs">Overdue</div>
                                    <div className="font-semibold text-xl text-red-600">{summary?.overdue ?? 0}</div>
                                </div>
                            </div>

                            <div className="mt-2">
                                <div className="text-sm text-default-500 mb-2">Priority breakdown</div>
                                <div className="space-y-3">
                                    {summary?.byPriority && Object.entries(summary?.byPriority).map(([p, cnt]: any) => {
                                        const total = summary?.total_task || 1
                                        const pct = Math.round((cnt / total) * 100)
                                        const color = p.toLowerCase() === 'urgent' ? 'danger' : p.toLowerCase() === 'high' ? 'primary' : p.toLowerCase() === 'medium' ? 'warning' : 'success' as any
                                        return (
                                            <div key={p} className="flex items-center gap-3">
                                                <Slider hideThumb value={pct} color={color}
                                                    startContent={<span className="text-sm capitalize">{p}</span>}
                                                    endContent={<p className="text-sm font-medium text-default-700">{pct}%</p>}
                                                />
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>

                            <div className="mt-4">
                                <div className="text-xs text-default-500 mb-2">Completion</div>
                                <Slider aria-label="Completion" className="w-full" color="secondary" value={completionPercent} hideThumb />
                                <div className="text-sm">{completionPercent}% completed</div>
                            </div>
                        </Card>
                    </div>
                </aside>
            </div>
        </div>
    );
};

export default Index;