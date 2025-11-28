"use client";
import React, { useMemo } from "react";
import { useParams } from "next/navigation";
import { useFetchUserById } from "@/libs/mutation/user/user-mutation";
import { Card } from "@heroui/card";
import { Slider } from "@heroui/slider"
import { useFetchTasks } from "@/libs/mutation/task/task-mutation";
import TaskCard from "../../task/_component/task-card";
import { Chip } from "@heroui/chip";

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
    const { data: userTaskes, isLoading: fetchingtasks } = useFetchTasks({ assignedTo: userId, limit: limit }) as any;

    console.log("user tasks:", userTaskes);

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

  const statusIsActive = userData.status === "active";
  const statusIsInactive = userData.status === "inactive";


    return (
        <div className="max-w-7xl mx-auto p-5 text-default-900">
            <div className="relative flex flex-col lg:flex-row gap-5 mb-4">
                <div className="flex-1">
                    <Card className="flex-1 rounded-xl p-4 shadow-sm border border-default-100">
                        <div className="flex items-center gap-4">
                            <div className="w-20 h-20 rounded-full flex items-center justify-center text-white font-bold text-2xl flex-shrink-0 bg-primary">{initials(userData.name)}</div>
                            <div className="flex-1">
                                <div className="flex justify-between items-center gap-3 flex-wrap">
                                    <h2 className="m-0 text-xl font-semibold">{userData.name}</h2>
                                    <div className="flex items-center gap-3">
                                        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-default/40 text-black dark:text-white">{userData.activerole || (userData.role && userData.role.join(", "))}</span>
                                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${statusIsActive ? "bg-success/20 text-success" : statusIsInactive ? "bg-default-400 text-white" : "bg-amber-500 text-white"}`}>{userData.status}</span>
                                    </div>
                                </div>
                                <div className="text-sm text-default-500">
                                    <div>Email: <strong className="text-default-900">{userData.email}</strong></div>
                                    <div>Phone: <strong className="text-default-900">{userData.phone || '—'}</strong></div>
                                </div>
                            </div>
                        </div>

                        <hr className="border-t border-default-100 my-2" />
                        <div className="">
                            <div className="flex flex-col gap-3">
                                <div>
                                    {summary?.byPriority && Object.keys(summary.byPriority).length > 0 && (
                                        <div className="mt-3">
                                            <div className="text-sm text-default-500">By priority</div>
                                            <div className="mt-2 flex gap-2 flex-wrap">
                                                {Object.entries(summary.byPriority).map(([p, cnt]) => (
                                                    <Chip key={p} variant="flat" className="rounded-md" endContent={<span>{cnt}</span>}>
                                                        <p className="text-xs">{p}</p>
                                                    </Chip>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </Card>
                    <div className="py-4">
                        <h1 className="text-xl font-semibold mb-4">
                            {`Tasks assigned to ${userData.name}`}
                        </h1>
                        <div className="flex flex-col gap-3">
                            {userTaskes?.data?.map((task: any) => (
                                <TaskCard task={task} key={task._id} userId={userId} />
                            ))}
                        </div>
                    </div>
                </div>

                <aside className="w-full lg:w-80 relative">
                    <Card className="p-4 border-default-100 sticky top-3 shadow-sm">
                        <div className="flex justify-between items-center mb-2">
                            <div className="font-semibold">Tasks summary</div>
                            <div className="text-sm text-default-500">Total: {summary?.total_task ?? 0}</div>
                        </div>

                        <div className="grid gap-3 grid-cols-2">
                            <div className="p-3 rounded-lg bg-success/20 dark:text-success">
                                <div className="text-xs ">Completed</div>
                                <div className="font-semibold text-2xl">{summary?.total_completed ?? 0}</div>
                            </div>

                            <div className="p-3 rounded-lg bg-secondary/20 dark:text-secondary">
                                <div className="text-xs">In Progress</div>
                                <div className="font-semibold text-2xl">{summary?.total_in_progress ?? 0}</div>
                            </div>

                            <div className="p-3 rounded-lg bg-warning/20 dark:text-warning">
                                <div className="text-xs ">Pending</div>
                                <div className="font-semibold text-2xl">{summary?.total_pending ?? 0}</div>
                            </div>

                            <div className="p-3 rounded-lg bg-blue-500/20 dark:text-blue-500">
                                <div className="text-xs text-default-500">On Hold</div>
                                <div className="font-semibold text-2xl">{summary?.total_on_hold ?? 0}</div>
                            </div>

                            <div className="p-3 rounded-lg bg-danger/20 dark:text-danger">
                                <div className="text-xs">Overdue</div>
                                <div className="font-semibold text-2xl text-red-600">{summary?.overdue ?? 0}</div>
                            </div>

                            <div className="p-3 rounded-lg bg-warning/20 dark:text-warning">
                                <div className="text-xs">Due Soon</div>
                                <div className="font-semibold text-2xl text-amber-600">{summary?.dueSoon ?? 0}</div>
                            </div>
                        </div>

                        <div className="mt-3">
                            <div className="text-xs text-default-500 mb-2">Completion</div>
                            <Slider
                                aria-label="Player progress"
                                className="max-w-md"
                                isDisabled
                                color="primary"
                                defaultValue={completionPercent}
                                hideThumb={true}
                            />
                            <div className="text-sm mt-1">{completionPercent}% completed</div>
                        </div>

                    </Card>
                </aside>
            </div>
            
        </div>
    );
};

export default Index;