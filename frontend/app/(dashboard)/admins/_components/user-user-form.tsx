"use client"
import React from 'react'
import { useForm, Controller } from 'react-hook-form'
import { Input } from '@heroui/input'
import { Button } from '@heroui/button'
import toast from 'react-hot-toast'
import { useCreateUser, useUpdateUser } from '@/libs/mutation/user/user-mutation'
import { useSelector } from 'react-redux'

const CreateUserForm = ({ defaultRole = 'employee', initialData = null, onClose }: any) => {
    const userdata = useSelector((state: any) => state.auth.user?.data);
    const activerole = userdata?.activerole;
    const { control, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm({
        defaultValues: {
            name: initialData?.name ?? '',
            email: initialData?.email ?? '',
            phone: initialData?.phone ?? '',
            password: '',
            role: initialData?.role ?? defaultRole,
        }
    })

    const createUser = useCreateUser() as any
    const updateUser = useUpdateUser() as any
    const role = watch('role')

    const onSubmit = async (data : any) => {
        try {
            if (initialData && initialData._id) {
                // editing
                const payload = { ...data }
                // if password empty, don't send it
                if (!payload.password) delete payload.password
                delete payload.role // role cannot be changed here
                await updateUser.mutateAsync({ id: initialData._id, payload })
                if (typeof onClose === 'function') onClose()
            } else {
                await createUser.mutateAsync(data)
                reset({
                    name: '',
                    email: '',
                    phone: '',
                    password: '',
                    role: defaultRole,
                })
                if (typeof onClose === 'function') onClose()
            }
        } catch (err : any) {
            console.error(err)
        }
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-lg">
            <div>
                <Controller
                    control={control}
                    name="name"
                    rules={{ required: 'Name is required', minLength: { value: 2, message: 'Name too short' } }}
                    render={({ field }) => (
                        <Input label="Full name" {...field} placeholder="Jane Doe" aria-label="Full name" />
                    )}
                />
                {errors.name?.message && <p className="text-sm text-danger mt-1">{String(errors.name?.message)}</p>}
            </div>

            <div>
                <Controller
                    control={control}
                    name="email"
                    rules={{ pattern: { value: /^[^@\s]+@[^@\s]+\.[^@\s]+$/, message: 'Invalid email' } }}
                    render={({ field }) => (
                        <Input label="Email address" {...field} placeholder="you@example.com" type="email" aria-label="Email address" />
                    )}
                />
                {errors.email?.message && <p className="text-sm text-danger mt-1">{String(errors.email?.message)}</p>}
            </div>

            <div>
                <Controller
                    control={control}
                    name="phone"
                    rules={{ required: 'Phone is required' }}
                    render={({ field }) => (
                        <Input
                            label="Phone number"
                            {...field}
                            value={field.value ?? ''}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                let val = e.target.value || ''
                                // remove leading 0s; if there's a leading '+', keep it and remove zeros after it
                                if (val.startsWith('+')) {
                                    val = '+' + val.slice(1).replace(/^0+/, '')
                                } else {
                                    val = val.replace(/^0+/, '')
                                }
                                field.onChange(val)
                            }}
                            placeholder="+1234567890"
                            aria-label="Phone number"
                        />
                    )}
                />
                {errors.phone?.message && <p className="text-sm text-danger mt-1">{String(errors.phone?.message)}</p>}
            </div>

            <div>
                <Controller
                    control={control}
                    name="password"
                    rules={{ required: !initialData ? 'Password is required' : false, minLength: { value: 6, message: 'Password too short' } }}
                    render={({ field }) => (
                        <Input label={initialData ? 'Password (leave blank to keep current)' : 'Password'} {...field} type="password" placeholder={initialData ? 'Leave blank to keep' : '••••••••'} aria-label="Password" />
                    )}
                />
                {errors.password && <p className="text-sm text-danger mt-1">{errors.password.message}</p>}
            </div>

            {activerole === 'superadmin' && (
                <div>
                    <label className="block text-sm font-medium mb-1">Role</label>
                    <Controller
                        control={control}
                        name="role"
                        render={({ field }) => (
                            <select {...field} className="w-full rounded border px-3 py-2">
                                <option value="employee">Employee</option>
                                <option value="admin">Admin</option>
                                <option value="superadmin">Superadmin</option>
                            </select>
                        )}
                    />
                </div>
            )}

            <div className="flex items-center justify-end gap-2">
                <Button type="submit" color="primary" isLoading={createUser.isLoading || updateUser.isLoading || isSubmitting}>{initialData ? 'Update' : 'Create'}</Button>
                <Button type="button" variant="light" onPress={() => reset()}>Reset</Button>
            </div>
        </form>
    )
}

export default CreateUserForm