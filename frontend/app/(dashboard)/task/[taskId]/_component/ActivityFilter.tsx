'use client'
import React from 'react'
import { Chip } from '@heroui/chip'
import { Autocomplete, AutocompleteItem } from '@heroui/autocomplete'
import { CheckSquare, Square } from 'lucide-react'
import { Button } from '@heroui/button'

type Props = {
  assignedUsers: any[]
  selectedUserId: string
  onSelect: (id: string) => void
}

export default function ActivityFilter({ assignedUsers, selectedUserId, onSelect }: Props) {
  
    return (
        <div className="flex gap-2 flex-wrap">
            <Button
                size='sm'
                color={selectedUserId == 'all' ? 'primary' : 'default'}
                onPress={() => onSelect('all')}
            >
                All
            </Button>

            {assignedUsers.map((u) => (
                <Chip
                    className='rounded-lg'
                    key={u._id || u.user_id}
                    color={String(selectedUserId) === String(u.user_id || u._id) ? 'primary' : 'default'}
                    isCloseable
                    endContent={String(selectedUserId) === String(u.user_id || u._id) ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                    onClick={() => onSelect(String(u.user_id || u._id))}
                >
                {u.name}
                </Chip>
            ))}
        </div>
    )
}
