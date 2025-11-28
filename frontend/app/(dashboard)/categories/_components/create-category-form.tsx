"use client"
import React from 'react'
import { useForm, Controller } from 'react-hook-form'
import { Input, Textarea } from '@heroui/input'
import { Button } from '@heroui/button'
import { Switch } from '@heroui/switch'
import { useCreateCategory, useUpdateCategory } from '@/libs/mutation/categories/category-mutation'

type FormValues = {
    name: string
    description?: string
    is_active: boolean
    color_code: string
}

const CreateCategoryForm = ({
    defaultValues,
    onSubmit,
    onSuccess,
}: {
    defaultValues?: Partial<FormValues> & { _id?: string }
    onSubmit?: (data: FormValues) => void
    onSuccess?: () => void
}) => {
    const createMutation = useCreateCategory() as any
    const updateMutation = useUpdateCategory() as any

    const mode = defaultValues && defaultValues._id ? 'edit' : 'create'

    const { control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
        defaultValues: {
            name: '',
            description: '',
            is_active: true,
            color_code: '#4F46E5',
            ...defaultValues,
        }
    })

    const submit = async (data: FormValues) => {
        if (onSubmit) return onSubmit(data)
        try {
            if (mode === 'create') {
                await createMutation.mutateAsync(data)
            } else {
                const id = (defaultValues as any)._id
                await updateMutation.mutateAsync({ id, payload: data })
            }
            reset({ name: '', description: '', is_active: true, color_code: '#4F46E5' })
            if (onSuccess) onSuccess()
        } catch (err) {
            console.error(err)
        }
    }

    return (
        <form onSubmit={handleSubmit(submit)} className="space-y-4 pb-3 ">
            <div>
                <Controller
                    name="name"
                    control={control}
                    rules={{ required: 'Name is required' }}
                    render={({ field }) => (
                        <Input label='Name' {...field} placeholder="Category name" aria-label="Category name" />
                    )}
                />
                {errors.name && <p className="text-sm text-danger mt-1">{errors.name.message}</p>}
            </div>

            <div>
                <Controller
                    name="description"
                    control={control}
                    render={({ field }) => (
                        <Textarea label='Description' {...field} placeholder="Short description" className="w-full rounded" />
                    )}
                />
                {errors.description && <p className="text-sm text-danger mt-1">{errors.description.message}</p>}
            </div>

            <div className="flex flex-col gap-4">
                <div className="flex-1">
                    <label className="block text-sm font-medium mb-1">Color</label>
                    <Controller
                        name="color_code"
                        control={control}
                        render={({ field }) => (
                            <div className="flex items-center gap-2">
                                <Input {...field} type="text" placeholder="#4F46E5" aria-label="Color code" />
                                <input value={field.value} onChange={(e) => field.onChange(e.target.value)} type="color" className="w-10 h-10 p-0 border-0" />
                            </div>
                        )}
                    />
                </div>

                <div className="flex-shrink-0">
                    <label className="block text-sm font-medium mb-1">Active</label>
                    <Controller
                        name="is_active"
                        control={control}
                        render={({ field }) => (
                            <label className="inline-flex items-center gap-2 cursor-pointer">
                                <Switch onValueChange={field.onChange} isSelected={field.value} />
                                <span className="text-sm">{field.value ? 'Active' : 'Inactive'}</span>
                            </label>
                        )}
                    />
                </div>
            </div>

            <div className="flex items-center justify-end gap-2">
                <Button type="button" variant="light" onPress={() => reset()}>Reset</Button>
                <Button type="submit" color="primary" isLoading={isSubmitting}>{mode === 'create' ? 'Create category' : 'Update category'}</Button>
            </div>
        </form>
    )
}

export default CreateCategoryForm
