'use client'
import React from 'react'
import { Avatar } from '@heroui/avatar'
import { Button } from '@heroui/button'
import { Trash2 } from 'lucide-react'

type Props = {
  act: any
  index: number
  total: number
  userdata: any
  taskId: string
  onDelete: (activityId: string) => Promise<void>
}

const fmt = (s?: string) => (s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-')

export default function ActivityItem({ act, index, total, userdata, taskId, onDelete }: Props) {
  const uid = userdata?.id || userdata?._id
  const actorRole = userdata?.activerole
  const isOwner = String(act.user_id?._id || act.user_id) === String(uid)
  const isAdmin = actorRole === 'admin' || actorRole === 'superadmin'
  const canDelete = isOwner || isAdmin

  return (
    <div className="flex gap-3 group cursor-pointer">
      <div className="flex flex-col items-center">
        <Avatar name={act.user_id?.name} size="sm" className="mb-1" color='primary' />
        {index < total - 1 && <div className="w-0.5 flex-1 bg-default-200 mt-1" />}
      </div>

      <div className="flex-1 pb-4  even:bg-default-100 p-2 rounded-2xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-bold mb-1 capitalize">
                {uid === String(act.user_id?._id || act.user_id) ? `${act?.user_id?.name} ( You ) ` : (
                    <>
                        {act.user_id?.name} 
                        <span className='text-xs lowercase text-default-600 font-semibold'>{`( ${act?.user_id?.email} )`}</span>
                        <span className='ml-2 text-xs text-danger italic font-semibold'>{act.status === 'deleted' ? ` - ( This activity was deleted by ${act?.user_id?.name} )` : ''}</span>
                    </>
                )}
            </p>
            <p className="text-sm mb-1">{act.action}</p>
            <p className="text-xs text-default-500">{fmt(act.timestamp)} • {String(act.user_id?._id || act.user_id) === String(uid) ? 'You' : act.user_id?.name}</p>
          </div>

          {canDelete && (
            <div className="ml-3 group-hover:visible invisible transition-all duration-100">
              <Button size='sm' color='danger' variant='flat' isIconOnly onPress={async () => onDelete(String(act._id))}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
