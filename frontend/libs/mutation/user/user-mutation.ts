// @ts-nocheck
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/components/base-url'
import toast from 'react-hot-toast'
import { useRouter } from 'next/navigation'

// Query keys
export const userKeys = {
	all: ['users'],
	list: (params?: any) => ['users', 'list', params],
	detail: (id: string | number) => ['users', 'detail', id],
}

// API calls
export const fetchUsers = async (params = {}) => {
	const { data } = await api.get('/user', { params })
	return data
}

export const fetchUserById = async (id) => {
	const { data } = await api.get(`/user/${id}`)
	return data
}

export const createUser = async (payload) => {
	const { data } = await api.post('/user/create', payload)
	return data
}

export const updateUser = async ({ id, payload }) => {
	const { data } = await api.put(`/user/${id}`, payload)
	return data
}

export const deleteUser = async (id) => {
	const { data } = await api.delete(`/user/${id}`)
	return data
}

// React Query hooks
export function useFetchUsers(params?, options?: any) {
	return useQuery({
		queryKey: userKeys.list(params),
		queryFn: () => fetchUsers(params),
		keepPreviousData: true,
		staleTime: 1000 * 60 * 1, // 1 minute
		refetchOnWindowFocus: false,
		...options,
	})
}

export function useFetchUserById(id, options?: any) {
	return useQuery({
		queryKey: userKeys.detail(id),
		queryFn: () => fetchUserById(id),
		enabled: !!id,
		staleTime: 1000 * 60 * 5, // 5 minutes
		refetchOnWindowFocus: false,
		...options,
	})
}

export function useCreateUser() {
	const queryClient = useQueryClient()
	const router = useRouter()
	return useMutation({
		mutationFn: createUser,
		onSuccess: (data) => {
			// Invalidate lists so new user appears
			queryClient.invalidateQueries({ queryKey: userKeys.all })
			queryClient.invalidateQueries({ queryKey: userKeys.list(undefined) })
			toast.success(data?.message || 'User created')
			// Optionally navigate to users list
			// router.push('/dashboard/users')
		},
		onError: (error) => {
			toast.error(error?.response?.data?.message || 'Could not create user')
		},
	})
}

export function useUpdateUser() {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: updateUser,
		// optimistic update
		onMutate: async ({ id, payload }) => {
			await queryClient.cancelQueries({ queryKey: userKeys.detail(id) })
			const previous = queryClient.getQueryData(userKeys.detail(id))
			// Update cache immediately
			queryClient.setQueryData(userKeys.detail(id), (old: any) => ({ ...old, data: { ...(old?.data || {}), ...payload } }))
			return { previous }
		},
		onError: (err, variables, context: any) => {
			toast.error(err?.response?.data?.message || 'Could not update user')
			if (context?.previous) {
				queryClient.setQueryData(userKeys.detail(variables.id), context.previous)
			}
		},
		onSuccess: (data, variables) => {
			toast.success(data?.message || 'User updated')
			// refresh detail and list
			queryClient.invalidateQueries({ queryKey: userKeys.detail(variables.id) })
			queryClient.invalidateQueries({ queryKey: userKeys.list(undefined) })
		},
	})
}

export function useDeleteUser() {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: deleteUser,
		onMutate: async (id) => {
			await queryClient.cancelQueries({ queryKey: userKeys.list(undefined) })
			const previous = queryClient.getQueryData(userKeys.list(undefined))
			// optimistic remove from list cache
			queryClient.setQueryData(userKeys.list(undefined), (old: any) => {
				if (!old?.data) return old
				return { ...old, data: old.data.filter((u) => String(u._id || u.id) !== String(id)) }
			})
			return { previous }
		},
		onError: (err, id, context: any) => {
			toast.error(err?.response?.data?.message || 'Could not delete user')
			if (context?.previous) queryClient.setQueryData(userKeys.list(undefined), context.previous)
		},
		onSuccess: (data) => {
			toast.success(data?.message || 'User deleted')
			queryClient.invalidateQueries({ queryKey: userKeys.list(undefined) })
		},
	})
}

export default {
	userKeys,
	fetchUsers,
	fetchUserById,
	createUser,
	updateUser,
	deleteUser,
	useFetchUsers,
	useFetchUserById,
	useCreateUser,
	useUpdateUser,
	useDeleteUser,
}
