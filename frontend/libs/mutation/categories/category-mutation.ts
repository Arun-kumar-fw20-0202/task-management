// @ts-nocheck
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/components/base-url'
import toast from 'react-hot-toast'

export const categoryKeys = {
  all: ['categories'],
  list: (params?: any) => ['categories', 'list', params],
  detail: (id: string | number) => ['categories', 'detail', id],
}

// API calls
export const fetchCategories = async (params = {}) => {
  const { data } = await api.get('/category', { params })
  return data
}

export const fetchCategoryById = async (id) => {
  const { data } = await api.get(`/category/${id}`)
  return data
}

export const createCategory = async (payload) => {
  const { data } = await api.post('/category/create', payload)
  return data
}

export const updateCategory = async ({ id, payload }) => {
  const { data } = await api.put(`/category/${id}`, payload)
  return data
}

export const deleteCategory = async (id) => {
  const { data } = await api.delete(`/category/${id}`)
  return data
}

// Hooks
export function useFetchCategories(params?, options?: any) {
  return useQuery({
    queryKey: categoryKeys.list(params),
    queryFn: () => fetchCategories(params),
    keepPreviousData: true,
    staleTime: 1000 * 60, // 1 minute
    refetchOnWindowFocus: false,
    ...options,
  })
}

export function useFetchCategoryById(id, options?: any) {
  return useQuery({
    queryKey: categoryKeys.detail(id),
    queryFn: () => fetchCategoryById(id),
    enabled: !!id,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
    ...options,
  })
}

export function useCreateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createCategory,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.all })
      queryClient.invalidateQueries({ queryKey: categoryKeys.list(undefined) })
      toast.success(data?.message || 'Category created')
    },
    onError: (error) => {
      toast.error(error?.response?.data?.message || 'Could not create category')
    },
  })
}

export function useUpdateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateCategory,
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: categoryKeys.detail(id) })
      const previous = queryClient.getQueryData(categoryKeys.detail(id))
      queryClient.setQueryData(categoryKeys.detail(id), (old: any) => ({ ...old, data: { ...(old?.data || {}), ...payload } }))
      return { previous }
    },
    onError: (err, variables, context: any) => {
      toast.error(err?.response?.data?.message || 'Could not update category')
      if (context?.previous) queryClient.setQueryData(categoryKeys.detail(variables.id), context.previous)
    },
    onSuccess: (data, variables) => {
      toast.success(data?.message || 'Category updated')
      queryClient.invalidateQueries({ queryKey: categoryKeys.detail(variables.id) })
      queryClient.invalidateQueries({ queryKey: categoryKeys.list(undefined) })
    },
  })
}

export function useDeleteCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteCategory,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: categoryKeys.list(undefined) })
      const previous = queryClient.getQueryData(categoryKeys.list(undefined))
      queryClient.setQueryData(categoryKeys.list(undefined), (old: any) => {
        if (!old?.data) return old
        return { ...old, data: old.data.filter((c) => String(c._id || c.id) !== String(id)) }
      })
      return { previous }
    },
    onError: (err, id, context: any) => {
      toast.error(err?.response?.data?.message || 'Could not delete category')
      if (context?.previous) queryClient.setQueryData(categoryKeys.list(undefined), context.previous)
    },
    onSuccess: (data) => {
      toast.success(data?.message || 'Category deleted')
      queryClient.invalidateQueries({ queryKey: categoryKeys.list(undefined) })
    },
  })
}

export default {
  categoryKeys,
  fetchCategories,
  fetchCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  useFetchCategories,
  useFetchCategoryById,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
}
