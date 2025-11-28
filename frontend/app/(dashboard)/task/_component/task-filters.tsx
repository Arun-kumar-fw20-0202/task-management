// @ts-nocheck
import { Select, SelectItem } from '@heroui/select'
import React from 'react'

const TaskFilters = ({filter, setFilter}) => {

    const handleDueDateWithFrom_to = (type) => { // type = today, this_week, this_month
        const today = new Date();
        let fromDate, toDate;
        if (type === 'today') {
            fromDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
            toDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
            setFilter({...filter, from: fromDate.toISOString(), to: toDate.toISOString()});
            return;
        } else if (type === 'this_week') {
            const firstDayOfWeek = today.getDate() - today.getDay();
            fromDate = new Date(today.getFullYear(), today.getMonth(), firstDayOfWeek);
            toDate = new Date(today.getFullYear(), today.getMonth(), firstDayOfWeek + 7);
            setFilter({...filter, from: fromDate.toISOString(), to: toDate.toISOString()});
            return;
        }
        else if (type === 'this_month') {
            fromDate = new Date(today.getFullYear(), today.getMonth(), 1);
            toDate = new Date(today.getFullYear(), today.getMonth() + 1, 1);
            setFilter({...filter, from: fromDate.toISOString(), to: toDate.toISOString()});
            return;
        }
        setFilter({...filter, from: '', to: ''});
    }
    
    return (
        <>
            <div className="grid grid-cols-4 gap-2">
                <Select variant='bordered' size='sm' label="Status" placeholder="All Status" className="w-full">
                    {['','pending' , 'in_progress', 'completed'].map((status) => (
                        <SelectItem key={status} value={status} onClick={() => setFilter({...filter, status: status})}>
                            {status == '' ? 'ALL' : status.replace('_', ' ').toUpperCase()}
                        </SelectItem>
                    ))}
                </Select>
                {/* Priority */}
                <Select variant='bordered' size='sm' label="Priority" placeholder="All Priority" className="w-full">
                    {['', 'low', 'medium', 'high', 'urgent'].map((priority) => (
                        <SelectItem key={priority} value={priority} onClick={() => setFilter({...filter, priority: priority})}>
                            {priority == '' ? 'ALL' : priority.toUpperCase()}
                        </SelectItem>
                    ))}
                </Select>
                {/* Due Date */}
                <Select variant='bordered' size='sm' label="Due Date" placeholder="All Due Dates" className="w-full">
                    {['all', 'today', 'this_week', 'this_month'].map((due) => (
                        <SelectItem key={due} value={due} onClick={() => handleDueDateWithFrom_to(due)}>
                            {due.replace('_', ' ').toUpperCase()}
                        </SelectItem>
                    ))}
                </Select>
                {/* Assigned To */}
            </div>
        </>
    )
}

export default TaskFilters