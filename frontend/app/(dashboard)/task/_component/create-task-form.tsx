// @ts-nocheck
"use client"

import React, { useMemo } from 'react'
import { useForm, Controller } from 'react-hook-form'
import CategoryAutocomplete from '@/components/autocomplete/task-category-autocomplete'
import { Select, SelectItem } from '@heroui/select'

import {
  useCreateTask,
  useUpdateTask,
} from '@/libs/mutation/task/task-mutation'
import toast from 'react-hot-toast'
import { Input, Textarea } from '@heroui/input'
import { Button } from '@heroui/button'
import { Chip } from '@heroui/chip'
import { Switch } from '@heroui/switch'
import UserAutocomplete from '@/components/autocomplete/user-auto-complete'

const priorities = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

/**
 * CreateTaskForm
 * Props:
 * - defaultValues: optional task object for edit
 * - onSuccess: callback called after successful create/update
 */
const CreateTaskForm = ({ defaultValues = null, onSuccess = () => {} }: { defaultValues?: any, onSuccess?: () => void }) => {
  // memoize derived default values for form initialization for performance
  const formDefaultValues = useMemo(() => ({
    title: defaultValues?.title || '',
    description: defaultValues?.description || '',
    // keep whole object for category so we can render name/description etc.
    categoryId: defaultValues?.categoryId || null,
    // store whole user objects for assignees when possible.
    // Prefer server-provided snapshot `assignedToInfo` (contains user_id,name,email) when editing.
    assignedTo: (defaultValues?.assignedToInfo || defaultValues?.assignedTo || []).map((a : any) => {
      if (!a) return null
      // assignedToInfo entries: { user_id, name, email }
      if (a.user_id) return { _id: a.user_id, name: a.name, email: a.email }
      return typeof a === 'string' ? { _id: a } : a
    }).filter(Boolean),
    priority: defaultValues?.priority || 'medium',
    dueDate: defaultValues?.dueDate ? new Date(defaultValues.dueDate).toISOString().slice(0,16) : '',
    reminder_enabled: defaultValues?.reminder?.is_enabled || false,
    reminder_date: defaultValues?.reminder?.reminder_date ? new Date(defaultValues.reminder.reminder_date).toISOString().slice(0,16) : '',
    attachments_csv: (defaultValues?.attachments || []).map((a : any) => a.url).join(', '),
  }), [defaultValues])

//   console.log('formDefaultValues', formDefaultValues)

  const { register, control, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting } } = useForm({ defaultValues: formDefaultValues }) as any

  // assignee names/emails come from server snapshots or autocomplete selection; no client-side fetch here

  const createTask = useCreateTask()
  const updateTask = useUpdateTask()

  const isEdit = Boolean(defaultValues && (defaultValues._id || defaultValues.id))

  const onSubmit = async (vals : any) => {
    try {
        const payload = {
        title: vals.title.trim(),
        description: vals.description?.trim() || undefined,
        categoryId: vals.categoryId?._id || vals.categoryId || undefined,
          // assignedTo: send array of objects { user_id, name?, email? } so backend can snapshot
          assignedTo: Array.isArray(vals.assignedTo)
            ? vals.assignedTo.map((u : any) => ({ user_id: u?._id || u?.id || String(u), name: u?.name, email: u?.email }))
            : String(vals.assignedTo).split(',').map(s => ({ user_id: s.trim() })).filter(Boolean),
        priority: vals.priority || 'medium',
        dueDate: vals.dueDate ? new Date(vals.dueDate).toISOString() : undefined,
        reminder: {
          is_enabled: Boolean(vals.reminder_enabled),
          reminder_date: vals.reminder_date ? new Date(vals.reminder_date).toISOString() : undefined,
        },
        attachments: vals.attachments_csv ? String(vals.attachments_csv).split(',').map(s => ({ url: s.trim() })) : undefined,
      }

      if (isEdit) {
        const id = defaultValues._id || defaultValues.id
        await updateTask.mutateAsync({ id, payload })
        onSuccess()
      } else {
        await createTask.mutateAsync(payload)
        reset(formDefaultValues)
        onSuccess()
      }
    } catch (err : any) {
      console.error(err)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Controller
          name="title"
          control={control}
          rules={{ required: 'Title is required', minLength: { value: 3, message: 'Minimum 3 characters' } }}
          render={({ field }) => (
            <Input {...field} size='sm' label="Task title"  
                isRequired={true}
                errorMessage={errors.title ? String(errors.title.message) : undefined}
            />
          )}
        />
      </div>

      <div>
        <Controller
            name="description"
            control={control}
            rules={{
                maxLength: { value: 1000, message: 'Maximum 1000 characters' },
                required: 'Description is required'
            }}
            render={({ field }) => (
                <Textarea 
                    {...field} size='sm' label="Description" rows={4}  
                    isRequired={true}
                    errorMessage={errors.description ? String(errors.description.message) : undefined}      
                />
            )}
        />
      </div>

      <div>
        <label className="block text-sm font-medium">Assignees</label>
        <Controller
          name="assignedTo"
          control={control}
          rules={{ validate: (v) => Array.isArray(v) && v.length > 0 || 'At least one assignee is required' }}
          render={({ field }) => (
            <div className="space-y-2">
              <UserAutocomplete
                aria-label="Add assignee"
                placeholder="Add assignee"
                size='sm'
                errorMessage={Array.isArray(field.value) && field.value.length === 0 ? 'At least one assignee is required' : undefined}
                label="Assignees"
                // when a user is selected, push the whole object into the assignedTo array
                onSelectChange={(item : any) => {
                  if (!item) return
                  const idOf = (u : any) => (u && (u._id || u.id)) ? String(u._id || u.id) : String(u)
                  const incomingId = idOf(item)
                  const current = Array.isArray(field.value) ? field.value.slice() : []
                  const exists = current.some((u) => idOf(u) === incomingId)
                  if (!exists) {
                    const next = [...current, item]
                    // use setValue to ensure RHF updates properly and triggers validation
                    setValue('assignedTo', next, { shouldValidate: true, shouldDirty: true })
                  }
                }}
              />

              <div className="flex flex-wrap gap-2">
                {(Array.isArray(field.value) ? field.value : []).map((userObj) => {
                  const uid = userObj?._id || userObj?.id || String(userObj)
                  // userObj should include name/email (either from assignedToInfo or autocomplete). If not, show id.
                  const userData = (userObj && (userObj.name || userObj.email)) ? userObj : { _id: uid }
                  return (
                    <Chip key={uid} size="sm" className="capitalize rounded-lg" color='warning' variant="flat" isCloseable onClose={() => {
                      const idOf = (u : any) => (u && (u._id || u.id)) ? String(u._id || u.id) : String(u)
                      const next = (Array.isArray(field.value) ? field.value : []).filter((x) => idOf(x) !== String(uid))
                      setValue('assignedTo', next, { shouldValidate: true, shouldDirty: true })
                    }}>
                        {userData?.name || userData?.email || uid}
                    </Chip>
                  )
                })}
              </div>
            </div>
          )}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium">Priority</label>
          <Controller
            name="priority"
            control={control}
            rules={{ required: 'Priority is required' }}
            render={({ field }) => (
              <Select {...field} 
                selectedKeys={new Set([field.value])}
              size='sm' label='Task Priority' isRequired={true} errorMessage={errors.priority ? String(errors.priority.message) : undefined}>
                {priorities.map((p) => (
                  <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                ))}
              </Select>
            )}
          />
        </div>

        <div>
          <label className="block text-sm font-medium">Due date</label>
          <Controller
            name="dueDate"
            control={control}
            render={({ field }) => (
              <Input {...field} type="datetime-local"  />
            )}
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium">Category</label>
        <Controller
          name="categoryId"
          control={control}
          render={({ field }) => (
            <CategoryAutocomplete
              {...field}
              value={field.value}
            //   selectedKeys={field.value}
              placeholder="Select category"
              aria-label="Select category"
              label="Category"
              size='sm'
              onSelectChange={(item : any) => {
                // always store the full selected object (or null)
                field.onChange(item || null)
                setValue('categoryId', item || null)
              }}
            />
          )}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 items-end">
        <div>
          <label className="inline-flex items-center gap-2">
            <Controller
              name="reminder_enabled"
              control={control}
              render={({ field }) => (
                <Switch onValueChange={field.onChange} isSelected={field.value} />
              )}
            />
            <span className="text-sm">Enable reminder</span>
          </label>
        </div>
        {/* show reminder date only when enabled */}
        {watch('reminder_enabled') && (
          <div>
            <label className="block text-sm font-medium">Reminder date</label>
            <Controller
              name="reminder_date"
              control={control}
              render={({ field }) => (
                <Input {...field} type="datetime-local"  />
              )}
            />
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium">Attachments (comma separated URLs)</label>
        <Controller
          name="attachments_csv"
          control={control}
          render={({ field }) => (
            <Input {...field} placeholder="https://... , https://..."  />
          )}
        />
      </div>

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="light" onPress={() => reset(formDefaultValues)}>Reset</Button>
        <Button type="submit" color="primary" isLoading={isSubmitting}>{isEdit ? 'Update Task' : 'Create Task'}</Button>
      </div>
    </form>
  )
}

export default CreateTaskForm