import { createContext, useContext, useState } from 'react'

const LayoutContext = createContext()

export const useLayout = () => {
  const context = useContext(LayoutContext)
  if (!context) {
    throw new Error('useLayout must be used within LayoutProvider')
  }
  return context
}

export const LayoutProvider = ({ children }) => {
  const [sidebarVisible, setSidebarVisible] = useState(true)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const hideSidebar = () => setSidebarVisible(false)
  const showSidebar = () => setSidebarVisible(true)
  const toggleSidebar = () => setSidebarVisible(prev => !prev)
  const collapseSidebar = () => setSidebarCollapsed(true)
  const expandSidebar = () => setSidebarCollapsed(false)
  const toggleCollapse = () => setSidebarCollapsed(prev => !prev)

  return (
    <LayoutContext.Provider
      value={{
        sidebarVisible,
        sidebarCollapsed,
        hideSidebar,
        showSidebar,
        toggleSidebar,
        collapseSidebar,
        expandSidebar,
        toggleCollapse,
      }}
    >
      {children}
    </LayoutContext.Provider>
  )
}
