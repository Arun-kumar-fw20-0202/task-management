"use client"
import React from 'react'
import { useForm, Controller } from 'react-hook-form'
import { Input } from '@heroui/input'
import { Button } from '@heroui/button'
import toast from 'react-hot-toast'
import { useCreateUser } from '@/libs/mutation/user/user-mutation'
import { useSelector } from 'react-redux'

const CreateUserForm = ({ defaultRole = 'employee' }) => {
    const userdata = useSelector((state: any) => state.auth.user?.data);
    const activerole = userdata?.activerole;
    const { control, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm({
        defaultValues: {
            name: '',
            email: '',
            phone: '',
            password: '',
            role: defaultRole,
            orgName: '',
        }
    })

    const createUser = useCreateUser() as any
    const role = watch('role')

    const onSubmit = async (data : any) => {
        try {
            await createUser.mutateAsync(data)
            reset({
                name: '',
                email: '',
                phone: '',
                password: '',
                role: defaultRole,
                orgName: '',
            })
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
                {errors.name && <p className="text-sm text-danger mt-1">{errors.name.message}</p>}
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
                {errors.email && <p className="text-sm text-danger mt-1">{errors.email.message}</p>}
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
                {errors.phone && <p className="text-sm text-danger mt-1">{errors.phone.message}</p>}
            </div>

            <div>
                <Controller
                    control={control}
                    name="password"
                    rules={{ required: 'Password is required', minLength: { value: 6, message: 'Password too short' } }}
                    render={({ field }) => (
                        <Input label="Password" {...field} type="password" placeholder="••••••••" aria-label="Password" />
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

            {role === 'admin' && (
                <div>
                    <Controller
                        control={control}
                        name="orgName"
                        rules={{ required: 'Organization name is required for admin' }}
                        render={({ field }) => (
                            <Input label="Organization name" {...field} placeholder="My Company" aria-label="Organization name" />
                        )}
                    />
                    {errors.orgName && <p className="text-sm text-danger mt-1">{errors.orgName.message}</p>}
                </div>
            )}

            <div className="flex items-center justify-end gap-2">
                <Button type="submit" color="primary" isLoading={createUser.isLoading || isSubmitting}>Create</Button>
                <Button type="button" variant="light" onPress={() => reset()}>Reset</Button>
            </div>
        </form>
    )
}

export default CreateUserForm