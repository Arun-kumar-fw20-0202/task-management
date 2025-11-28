// @ts-nocheck
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/components/base-url'
import toast from 'react-hot-toast'

export const taskKeys = {
  all: ['tasks'],
  list: (params?: any) => ['tasks', 'list', params],
  detail: (id: string | number) => ['tasks', 'detail', id],
  summary: (params?: any) => ['tasks', 'summary', params],
}

// API calls
export const fetchTasks = async (params = {}) => {
  const { data } = await api.get('/tasks', { params })
  return data
}

export const fetchTaskById = async (id) => {
  const { data } = await api.get(`/tasks/${id}`)
  return data
}

export const fetchTaskActivities = async (taskId) => {
  const { data } = await api.get(`/tasks/${taskId}/activity`)
  return data
}

export const fetchTaskSummary = async (params = {}) => {
  const { data } = await api.get('/tasks/summary', { params })
  return data
}

export const createTask = async (payload) => {
  const { data } = await api.post('/tasks/create', payload)
  return data
}

export const updateTask = async ({ id, payload }) => {
  const { data } = await api.patch(`/tasks/${id}`, payload)
  return data
}

export const deleteTask = async (id) => {
  const { data } = await api.delete(`/tasks/${id}`)
  return data
}

export const addTaskActivity = async ({ taskId, payload }) => {
  const { data } = await api.post(`/tasks/${taskId}/activity`, payload)
  return data
}

export const deleteTaskActivity = async ({ taskId, activityId }) => {
  const { data } = await api.delete(`/tasks/${taskId}/activity/${activityId}`)
  return data
}

export const updateAssigneeStatus = async ({ taskId, assigneeId, status }) => {
  const { data } = await api.patch(`/tasks/${taskId}/assignee/${assigneeId}/status`, { status })
  return data
}

// Hooks
export function useFetchTasks(params?, options?: any) {
  return useQuery({
    queryKey: taskKeys.list(params),
    queryFn: () => fetchTasks(params),
    keepPreviousData: true,
    staleTime: 1000 * 30, // 30s
    refetchOnWindowFocus: false,
    ...options,
  })
}

export function useFetchTaskById(id, options?: any) {
  return useQuery({
    queryKey: taskKeys.detail(id),
    queryFn: () => fetchTaskById(id),
    enabled: !!id,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export function useFetchTaskActivities(taskId, options?: any) {
  const key = ['tasks', 'activities', taskId]
  return useQuery({
    queryKey: key,
    queryFn: () => fetchTaskActivities(taskId),
    enabled: !!taskId,
    staleTime: 1000 * 30,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export function useFetchTaskSummary(params?, options?: any) {
  return useQuery({
    queryKey: taskKeys.summary(params),
    queryFn: () => fetchTaskSummary(params),
    keepPreviousData: true,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
    ...options,
  })
}

export function useCreateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createTask,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all })
      queryClient.invalidateQueries({ queryKey: taskKeys.list(undefined) })
      toast.success(data?.message || 'Task created')
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Could not create task')
    },
  })
}

export function useUpdateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateTask,
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.detail(id) })
      const previous = queryClient.getQueryData(taskKeys.detail(id))
      // optimistic detail update
      queryClient.setQueryData(taskKeys.detail(id), (old: any) => ({ ...old, data: { ...(old?.data || {}), ...payload } }))
      return { previous }
    },
    onError: (err, variables, context: any) => {
      toast.error(err?.response?.data?.message || 'Could not update task')
      if (context?.previous) queryClient.setQueryData(taskKeys.detail(variables.id), context.previous)
    },
    onSuccess: (data, variables) => {
      toast.success(data?.message || 'Task updated')
      queryClient.invalidateQueries({ queryKey: taskKeys.detail(variables.id) })
      queryClient.invalidateQueries({ queryKey: taskKeys.list(undefined) })
    },
  })
}

export function useDeleteTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteTask,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.list(undefined) })
      const previous = queryClient.getQueryData(taskKeys.list(undefined))
      queryClient.setQueryData(taskKeys.list(undefined), (old: any) => {
        if (!old?.data) return old
        return { ...old, data: old.data.filter((t) => String(t._id || t.id) !== String(id)) }
      })
      return { previous }
    },
    onError: (err, id, context: any) => {
      toast.error(err?.response?.data?.message || 'Could not delete task')
      if (context?.previous) queryClient.setQueryData(taskKeys.list(undefined), context.previous)
    },
    onSuccess: (data) => {
      toast.success(data?.message || 'Task deleted')
      queryClient.invalidateQueries({ queryKey: taskKeys.list(undefined) })
    },
  })
}

export function useAddTaskActivity() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: addTaskActivity,
    onMutate: async ({ taskId, payload }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all })
      const previous = queryClient.getQueryData(taskKeys.detail(taskId))
      // optimistic: append a temporary activity to detail
      queryClient.setQueryData(taskKeys.detail(taskId), (old: any) => {
        const prev = old?.data || {}
        const tmp = { _id: `tmp-${Date.now()}`, user_id: payload.user_id || 'me', action: payload.action || '', timestamp: new Date().toISOString() }
        return { ...old, data: { ...prev, activity: [...(prev.activity || []), tmp] } }
      })
      return { previous }
    },
    onError: (err, vars, context: any) => {
      toast.error(err?.response?.data?.message || 'Could not add activity')
      if (context?.previous) queryClient.setQueryData(taskKeys.detail(vars.taskId), context.previous)
    },
    onSuccess: (data, vars) => {
      toast.success(data?.message || 'Activity added')
      queryClient.invalidateQueries({ queryKey: taskKeys.detail(vars.taskId) })
      queryClient.invalidateQueries({ queryKey: ['tasks','activities', vars.taskId] })
    },
  })
}

export function useDeleteTaskActivity() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteTaskActivity,
    onMutate: async ({ taskId, activityId }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all })
      const previous = queryClient.getQueryData(taskKeys.detail(taskId))
      // optimistic removal
      queryClient.setQueryData(taskKeys.detail(taskId), (old: any) => {
        const prev = old?.data || {}
        return { ...old, data: { ...prev, activity: (prev.activity || []).filter((a) => String(a._id) !== String(activityId)) } }
      })
      return { previous }
    },
    onError: (err, vars, context: any) => {
      toast.error(err?.response?.data?.message || 'Could not remove activity')
      if (context?.previous) queryClient.setQueryData(taskKeys.detail(vars.taskId), context.previous)
    },
    onSuccess: (data, vars) => {
      toast.success(data?.message || 'Activity removed')
      queryClient.invalidateQueries({ queryKey: taskKeys.detail(vars.taskId) })
      queryClient.invalidateQueries({ queryKey: ['tasks','activities', vars.taskId] })
    },
  })
}

export function useUpdateAssigneeStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateAssigneeStatus,
    onMutate: async ({ taskId, assigneeId, status }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all })
      const previous = queryClient.getQueryData(taskKeys.detail(taskId))
      // optimistic: update assignedToInfo in detail
      queryClient.setQueryData(taskKeys.detail(taskId), (old: any) => {
        if (!old?.data) return old
        const copy = JSON.parse(JSON.stringify(old))
        copy.data.assignedToInfo = (copy.data.assignedToInfo || []).map((a) => {
          if (String(a.user_id) === String(assigneeId)) {
            const now = new Date().toISOString()
            const updated = { ...a, status }
            if (status === 'in_progress' && !a.started_at) updated.started_at = now
            if (status === 'completed') updated.completed_at = a.completed_at || now
            if (status === 'pending') { updated.started_at = undefined; updated.completed_at = undefined }
            return updated
          }
          return a
        })
        return copy
      })
      return { previous }
    },
    onError: (err, vars, context: any) => {
      toast.error(err?.response?.data?.message || 'Could not update status')
      if (context?.previous) queryClient.setQueryData(taskKeys.detail(vars.taskId), context.previous)
    },
    onSuccess: (data, vars) => {
      toast.success(data?.message || 'Status updated')
      queryClient.invalidateQueries({ queryKey: taskKeys.detail(vars.taskId) })
      queryClient.invalidateQueries({ queryKey: taskKeys.list(undefined) })
    },
  })
}

export default {
  taskKeys,
  fetchTasks,
  fetchTaskById,
  fetchTaskActivities,
  createTask,
  updateTask,
  deleteTask,
  addTaskActivity,
  deleteTaskActivity,
  useFetchTasks,
  useFetchTaskById,
  useFetchTaskActivities,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  useAddTaskActivity,
  useDeleteTaskActivity,
  fetchTaskSummary,
  useFetchTaskSummary,
}
