// @ts-nocheck
'use client'
import { useFetchCategories, useFetchCategoryById } from '@/libs/mutation/categories/category-mutation'
import { Autocomplete, AutocompleteItem } from '@heroui/autocomplete'
import { Avatar } from '@heroui/avatar'
import React from 'react'

const CategoryAutocomplete = ({ onSelectChange={}, ...props }) => {
   const [limit, setLimit] = React.useState(20)
   const [search, setSearch] = React.useState('')

   const { data: category, isLoading: fetching, isRefetching } = useFetchCategories({ search, limit })

   // Try to hydrate the selected item when a default key/value is provided.
   // Support common prop names: defaultSelectedKey, selectedKey, value, defaultValue
   const providedKey = props.defaultSelectedKey ?? props.selectedKey ?? props.value ?? props.defaultValue

   // normalize id if the provided value is an object
   const selectedId = React.useMemo(() => {
      if (!providedKey) return null
      if (typeof providedKey === 'string' || typeof providedKey === 'number') return String(providedKey)
      if (providedKey && typeof providedKey === 'object') {
         return providedKey._id ?? providedKey.id ?? null
      }
      return null
   }, [providedKey])

   const { data: singleCategoryData, isLoading: fetchingSingle } = useFetchCategoryById(selectedId, { enabled: Boolean(selectedId) })

   
   var debounderTimer = null;
   const handleSearch = (e) => {
      clearTimeout(debounderTimer);
      debounderTimer = setTimeout(() => {
         setSearch(e);
      }, 1000);
   }
   
   
   // build items list once so we can resolve selection keys to full objects
   const defaultItems = (() => {
      const list = []
      if (singleCategoryData && singleCategoryData.data) list.push(singleCategoryData.data)
      const pageItems = category?.data || []
      const seen = new Set(list.map(i => String(i._id)))
      for (const it of pageItems) {
         if (!seen.has(String(it._id))) {
            seen.add(String(it._id))
            list.push(it)
         }
      }
      return list
   })()

   const handleSelection = (sel) => {
      if (!sel) return onSelectChange(null)
      // if sel is an object, return it directly
      if (typeof sel === 'object') return onSelectChange(sel)
      // otherwise try to find the object by id in the combined list
      const found = defaultItems.find((i) => String(i._id ?? i.id) === String(sel))
      if (found) return onSelectChange(found)
      // fallback: return minimal object with id
      return onSelectChange({ _id: sel })
   }

   return (
      <>
         <Autocomplete
            {...props}
            isLoading={fetching || isRefetching || fetchingSingle}
            aria-label="Select category"
            defaultItems={defaultItems}
            popoverProps={{
               offset: 10,
            }}
            onInputChange={(e) => handleSearch(e)}
            onSelectionChange={handleSelection}
         >
            {(item) => (
               <AutocompleteItem key={item?._id} textValue={item?.name}>
                  <div className="flex justify-between items-center">
                     <div className="flex gap-2 items-center">
                        <Avatar name={item?.name} className="flex-shrink-0" size="sm" />
                        <div className="flex flex-col">
                           <span className="text-small">{item?.name}</span>
                           <span className="text-tiny text-default-400">{item?.description}</span>
                        </div>
                     </div>
                  </div>
               </AutocompleteItem>
            )}
         </Autocomplete>
      </>  
   )
}

export default CategoryAutocomplete