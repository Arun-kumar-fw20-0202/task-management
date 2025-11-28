import { SidebarComp } from '@/components/sidebr/side-bar'
import AuthProvider from '@/providers/auth-providers'
import React from 'react'

const layout = ( { children } : any ) => {
  return (
    <AuthProvider>
      <SidebarComp>
        {children}
      </SidebarComp>
    </AuthProvider>
  )
}

export default layout