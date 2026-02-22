import { useState, useEffect } from 'react'
import './index.css'

function App() {
  const [activeTab, setActiveTab] = useState('brief') // 'brief', 'history', 'settings'
  const [siteName, setSiteName] = useState('')
  const [supervisorName, setSupervisorName] = useState('')
  const [defaultSupervisorName, setDefaultSupervisorName] = useState('')
  const [tasks, setTasks] = useState('')
  const [tools, setTools] = useState('')
  const [safetyFocus, setSafetyFocus] = useState('Mechanical Engineering Safety')

  const [briefHistory, setBriefHistory] = useState([])
  const [customEhss, setCustomEhss] = useState([])
  const [newEhsInput, setNewEhsInput] = useState('')

  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('bradford_theme')
    if (savedTheme) return savedTheme === 'dark'
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  // Load initial settings and history
  useEffect(() => {
    const savedSite = localStorage.getItem('bradford_site')
    if (savedSite) setSiteName(savedSite)

    const defaultSuper = localStorage.getItem('bradford_default_supervisor')
    const savedSuper = localStorage.getItem('bradford_supervisor')

    if (defaultSuper) {
      setDefaultSupervisorName(defaultSuper)
      if (!savedSuper) setSupervisorName(defaultSuper) // Populate if no specific supervisor was saved
      else setSupervisorName(savedSuper)
    } else if (savedSuper) {
      setSupervisorName(savedSuper)
    }

    const savedHistory = localStorage.getItem('bradford_history')
    if (savedHistory) {
      try {
        setBriefHistory(JSON.parse(savedHistory))
      } catch (e) {
        console.error("Failed to parse history", e)
      }
    }

    const savedEhss = localStorage.getItem('bradford_custom_ehs')
    if (savedEhss) {
      try {
        setCustomEhss(JSON.parse(savedEhss))
      } catch (e) {
        console.error("Failed to parse custom EHS", e)
      }
    }
  }, [])

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem('bradford_site', siteName)
  }, [siteName])

  useEffect(() => {
    localStorage.setItem('bradford_supervisor', supervisorName)
  }, [supervisorName])

  useEffect(() => {
    localStorage.setItem('bradford_default_supervisor', defaultSupervisorName)
  }, [defaultSupervisorName])

  useEffect(() => {
    localStorage.setItem('bradford_history', JSON.stringify(briefHistory))
  }, [briefHistory])

  useEffect(() => {
    localStorage.setItem('bradford_custom_ehs', JSON.stringify(customEhss))
  }, [customEhss])

  useEffect(() => {
    localStorage.setItem('bradford_theme', isDarkMode ? 'dark' : 'light')
    if (isDarkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [isDarkMode])

  const handleSiteChange = (e) => {
    setSiteName(e.target.value)
  }

  const handleSupervisorChange = (e) => {
    setSupervisorName(e.target.value)
  }

  const defaultEhsOptions = [
    'Mechanical Engineering Safety',
    'Electrical Work Safety',
    'Lifting & Rigging',
    'Working at Heights',
    'Confined Space Entry',
    'Hot Work (Welding/Cutting)',
    'Material Handling & Ergonomics'
  ]
  const allEhsOptions = [...defaultEhsOptions, ...customEhss]

  // Helper to generate the message body
  const generateMessageBody = (data) => {
    let focusEmoji = '⚠️'
    if (data.safetyFocus.includes('Mechanical')) focusEmoji = '⚙️'
    else if (data.safetyFocus.includes('Electrical')) focusEmoji = '⚡'
    else if (data.safetyFocus.includes('Lifting')) focusEmoji = '🏗️'
    else if (data.safetyFocus.includes('Height')) focusEmoji = '🪜'
    else if (data.safetyFocus.includes('Confined')) focusEmoji = '🕳️'
    else if (data.safetyFocus.includes('Hot Work')) focusEmoji = '🔥'
    else if (data.safetyFocus.includes('Material')) focusEmoji = '📦'

    return `*BRADFORD LOGISTICS - DAILY BRIEF*\n\n` +
      `📅 *Date:* ${data.date}\n` +
      `📍 *Site:* ${data.siteName}\n` +
      `👤 *Supervisor:* ${data.supervisorName}\n\n` +
      `🛠️ *Job Scope:*\n${data.tasks}\n\n` +
      `🧰 *Specialized Tools:*\n${data.tools || 'None Required'}\n\n` +
      `${focusEmoji} *EHS Safety Focus:*\n${data.safetyFocus}\n\n` +
      `_Acknowledged & Confirmed_`
  }

  const handleShare = async () => {
    // 1. Validation
    if (!siteName || !supervisorName || !tasks || !safetyFocus) {
      alert("Please fill in all required fields before sharing.")
      return
    }

    const todayDate = new Date().toLocaleDateString('en-SG', {
      day: 'numeric', month: 'short', year: 'numeric'
    })

    const briefData = {
      date: todayDate,
      siteName,
      supervisorName,
      tasks,
      tools,
      safetyFocus,
      id: Date.now().toString() // unique ID for history
    }

    // 2. Add to history
    setBriefHistory(prev => [briefData, ...prev])

    // 3. Generate Message
    const message = generateMessageBody(briefData)

    // 4. Share Logic
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Daily Operational Brief',
          text: message,
        })
      } catch (error) {
        console.log('Error sharing or sharing cancelled', error)
      }
    } else {
      // Fallback for desktop/unsupported browsers: Open WhatsApp link
      const encodedMessage = encodeURIComponent(message)
      window.open(`https://wa.me/?text=${encodedMessage}`, '_blank')
    }
  }

  const handleResend = async (historicalData) => {
    const message = generateMessageBody(historicalData)

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Daily Operational Brief (Resend)',
          text: message,
        })
      } catch (error) {
        console.log('Error sharing or sharing cancelled', error)
      }
    } else {
      const encodedMessage = encodeURIComponent(message)
      window.open(`https://wa.me/?text=${encodedMessage}`, '_blank')
    }
  }

  const handleClearHistory = () => {
    if (window.confirm("Are you sure you want to clear all history? This cannot be undone.")) {
      setBriefHistory([])
    }
  }

  const handleExportCSV = () => {
    if (briefHistory.length === 0) {
      alert("No history to export.")
      return
    }

    const headers = ["Date", "Site Name", "Supervisor", "Task Description", "Tools Required", "EHS Safety Focus"]
    const rows = briefHistory.map(b => [
      `"${b.date}"`,
      `"${b.siteName.replace(/"/g, '""')}"`,
      `"${b.supervisorName.replace(/"/g, '""')}"`,
      `"${b.tasks.replace(/"/g, '""')}"`,
      `"${(b.tools || '').replace(/"/g, '""')}"`,
      `"${b.safetyFocus.replace(/"/g, '""')}"`
    ])

    const csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n")

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `bradford_brief_history_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link) // Required for FF
    link.click()
    document.body.removeChild(link)
  }

  const handleAddCustomEhs = () => {
    if (newEhsInput.trim() && !allEhsOptions.includes(newEhsInput.trim())) {
      setCustomEhss(prev => [...prev, newEhsInput.trim()])
      setNewEhsInput('')
    }
  }

  const handleRemoveCustomEhs = (ehsToRemove) => {
    setCustomEhss(prev => prev.filter(e => e !== ehsToRemove))
    if (safetyFocus === ehsToRemove) {
      setSafetyFocus(defaultEhsOptions[0]) // reset to default if the selected one is removed
    }
  }

  const renderBriefTab = () => (
    <div className="space-y-4">
      {/* Location & Lead Card */}
      <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-sm border border-border-light dark:border-border-dark overflow-hidden">
        <div className="bg-gray-50 dark:bg-gray-800/50 px-4 py-3 border-b border-border-light dark:border-border-dark flex items-center">
          <span className="material-icons text-primary dark:text-blue-400 mr-2 text-xl">location_on</span>
          <h2 className="font-semibold text-text-light dark:text-text-dark">Location & Lead</h2>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider mb-1">Project Site</label>
            <input
              type="text"
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              className="w-full bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark rounded-md px-3 py-2 text-text-light dark:text-text-dark focus:ring-2 focus:ring-primary focus:border-primary transition-colors duration-200"
              placeholder="e.g. Jurong Port"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider mb-1">Supervisor Name</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-text-muted-light dark:text-text-muted-dark"><span className="material-icons text-sm">person</span></span>
              <input
                type="text"
                value={supervisorName}
                onChange={(e) => setSupervisorName(e.target.value)}
                className="w-full bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark rounded-md pl-9 pr-3 py-2 text-text-light dark:text-text-dark focus:ring-2 focus:ring-primary focus:border-primary transition-colors duration-200"
                placeholder="e.g. John Tan"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Job Scope Card */}
      <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-sm border border-border-light dark:border-border-dark overflow-hidden">
        <div className="bg-gray-50 dark:bg-gray-800/50 px-4 py-3 border-b border-border-light dark:border-border-dark flex items-center">
          <span className="material-icons text-primary dark:text-blue-400 mr-2 text-xl">build</span>
          <h2 className="font-semibold text-text-light dark:text-text-dark">Job Scope</h2>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider mb-1">Task Description</label>
            <textarea
              value={tasks}
              onChange={(e) => setTasks(e.target.value)}
              rows="3"
              className="w-full bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark rounded-md px-3 py-2 text-text-light dark:text-text-dark focus:ring-2 focus:ring-primary focus:border-primary transition-colors duration-200 resize-none"
              placeholder="Describe the key activities planned for today..."
            ></textarea>
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider mb-1">Specialized Tools Needed</label>
            <input
              type="text"
              value={tools}
              onChange={(e) => setTools(e.target.value)}
              className="w-full bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark rounded-md px-3 py-2 text-text-light dark:text-text-dark focus:ring-2 focus:ring-primary focus:border-primary transition-colors duration-200"
              placeholder="e.g. 50T Mobile Crane"
            />
          </div>
        </div>
      </div>

      {/* Safety Focus Card */}
      <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-sm border-l-4 border-l-secondary border-t border-r border-b border-border-light dark:border-border-dark overflow-hidden">
        <div className="bg-red-50/30 dark:bg-red-900/10 px-4 py-3 border-b border-border-light dark:border-border-dark flex items-center justify-between">
          <div className="flex items-center">
            <span className="material-icons text-secondary mr-2 text-xl">health_and_safety</span>
            <h2 className="font-semibold text-text-light dark:text-text-dark">EHS Safety Focus</h2>
          </div>
          <span className="text-[0.65rem] font-bold text-secondary uppercase tracking-wider border border-secondary/30 px-2 py-0.5 rounded text-red-600 dark:text-red-400">Required</span>
        </div>
        <div className="p-4">
          <label className="block text-xs font-semibold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider mb-1">Select Focus Area</label>
          <select
            value={safetyFocus}
            onChange={(e) => setSafetyFocus(e.target.value)}
            className="w-full bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark rounded-md px-3 py-2 text-text-light dark:text-text-dark focus:ring-2 focus:ring-secondary focus:border-secondary transition-colors duration-200 appearance-none"
            style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236B7280'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center', backgroundSize: '1em' }}
          >
            <optgroup label="Default Options">
              {defaultEhsOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </optgroup>
            {customEhss.length > 0 && (
              <optgroup label="Custom Options">
                {customEhss.map(opt => <option key={opt} value={opt}>{opt}</option>)}
              </optgroup>
            )}
          </select>
          <div className="mt-3 flex items-start text-xs text-text-muted-light dark:text-text-muted-dark">
            <span className="material-icons text-[14px] mr-1 mt-0.5 text-gray-400">info</span>
            <p>Ensure toolbox talk covers this topic.</p>
          </div>
        </div>
      </div>

      {/* Share Button Section */}
      <div className="pt-2 pb-6">
        <div className="flex items-center justify-center mb-3 text-xs text-text-muted-light dark:text-text-muted-dark">
          <span className="w-2 h-2 rounded-full bg-green-500 mr-2"></span>
          Confirm Receipt & Notify Team
        </div>
        <button
          onClick={handleShare}
          className="w-full bg-secondary hover:bg-[#E65C00] text-white font-semibold py-3.5 px-4 rounded-lg shadow-md hover:shadow-lg transition-all active:scale-[0.98] flex items-center justify-center"
        >
          <img src="https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg" alt="WhatsApp" className="w-5 h-5 mr-2 filter brightness-0 invert" />
          Share Brief to WhatsApp
        </button>
      </div>
    </div>
  )

  const renderHistoryTab = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xl font-semibold text-text-light dark:text-text-dark">Submissions History</h2>
        <span className="text-sm text-text-muted-light dark:text-text-muted-dark">{briefHistory.length} Total</span>
      </div>

      {briefHistory.length === 0 ? (
        <div className="text-center py-10 bg-surface-light dark:bg-surface-dark rounded-xl border border-border-light dark:border-border-dark border-dashed">
          <span className="material-icons text-4xl text-text-muted-light dark:text-text-muted-dark mb-2">history</span>
          <p className="text-text-muted-light dark:text-text-muted-dark">No briefs generated yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {briefHistory.map((brief) => (
            <div key={brief.id} className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-sm border border-border-light dark:border-border-dark overflow-hidden p-4">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="font-semibold text-lg text-text-light dark:text-text-dark leading-tight">{brief.siteName}</h3>
                  <p className="text-xs text-text-muted-light dark:text-text-muted-dark mt-0.5">{brief.date}</p>
                </div>
                <button
                  onClick={() => handleResend(brief)}
                  className="flex items-center justify-center bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-text-light dark:text-text-dark text-xs font-semibold py-1.5 px-3 rounded-md transition-colors"
                >
                  <span className="material-icons text-[16px] mr-1">send</span>
                  Resend
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-y-2 text-sm text-text-light dark:text-text-dark/80">
                <div><span className="text-text-muted-light dark:text-text-muted-dark text-xs block">Supervisor</span> {brief.supervisorName}</div>
                <div><span className="text-text-muted-light dark:text-text-muted-dark text-xs block">Safety Focus</span> <span className="truncate block pr-2">{brief.safetyFocus}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )

  const renderSettingsTab = () => (
    <div className="space-y-4">
      {/* Profile Persistence Settings */}
      <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-sm border border-border-light dark:border-border-dark overflow-hidden">
        <div className="bg-gray-50 dark:bg-gray-800/50 px-4 py-3 border-b border-border-light dark:border-border-dark flex items-center">
          <span className="material-icons text-primary dark:text-blue-400 mr-2 text-xl">manage_accounts</span>
          <h2 className="font-semibold text-text-light dark:text-text-dark">Profile Settings</h2>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider mb-1">Default Supervisor Name</label>
            <p className="text-xs text-text-muted-light dark:text-text-muted-dark mb-2">Auto-populates the supervisor field on new briefs.</p>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-text-muted-light dark:text-text-muted-dark"><span className="material-icons text-sm">person</span></span>
              <input
                type="text"
                value={defaultSupervisorName}
                onChange={(e) => setDefaultSupervisorName(e.target.value)}
                className="w-full bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark rounded-md pl-9 pr-3 py-2 text-text-light dark:text-text-dark focus:ring-2 focus:ring-primary focus:border-primary transition-colors duration-200"
                placeholder="e.g. John Tan"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Custom EHS List */}
      <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-sm border border-border-light dark:border-border-dark overflow-hidden">
        <div className="bg-gray-50 dark:bg-gray-800/50 px-4 py-3 border-b border-border-light dark:border-border-dark flex items-center">
          <span className="material-icons text-primary dark:text-blue-400 mr-2 text-xl">list_alt</span>
          <h2 className="font-semibold text-text-light dark:text-text-dark">Custom EHS Topics</h2>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider mb-1">Add New Safety Topic</label>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={newEhsInput}
                onChange={(e) => setNewEhsInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddCustomEhs()}
                className="flex-grow bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark rounded-md px-3 py-2 text-text-light dark:text-text-dark focus:ring-2 focus:ring-primary focus:border-primary transition-colors duration-200"
                placeholder="e.g. Chemical Handling"
              />
              <button
                onClick={handleAddCustomEhs}
                className="bg-primary hover:bg-blue-800 text-white font-semibold py-2 px-4 rounded-md transition-colors"
              >
                Add
              </button>
            </div>
          </div>

          {customEhss.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-text-muted-light dark:text-text-muted-dark uppercase tracking-wider mb-2">Your Custom Topics</label>
              <ul className="space-y-2">
                {customEhss.map(ehs => (
                  <li key={ehs} className="flex justify-between items-center bg-gray-50 dark:bg-gray-800/50 px-3 py-2 rounded border border-border-light dark:border-border-dark">
                    <span className="text-sm text-text-light dark:text-text-dark">{ehs}</span>
                    <button
                      onClick={() => handleRemoveCustomEhs(ehs)}
                      className="text-red-500 hover:text-red-700 transition-colors p-1"
                      title="Remove"
                    >
                      <span className="material-icons text-sm block">delete</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Data Management */}
      <div className="bg-surface-light dark:bg-surface-dark rounded-xl shadow-sm border border-border-light dark:border-border-dark overflow-hidden">
        <div className="bg-gray-50 dark:bg-gray-800/50 px-4 py-3 border-b border-border-light dark:border-border-dark flex items-center">
          <span className="material-icons text-primary dark:text-blue-400 mr-2 text-xl">storage</span>
          <h2 className="font-semibold text-text-light dark:text-text-dark">Data Management</h2>
        </div>
        <div className="p-4 space-y-3">
          <button
            onClick={handleExportCSV}
            className="w-full flex justify-between items-center bg-background-light dark:bg-background-dark hover:bg-gray-50 dark:hover:bg-gray-800 border border-border-light dark:border-border-dark text-text-light dark:text-text-dark py-3 px-4 rounded-md transition-colors"
          >
            <div className="flex items-center">
              <span className="material-icons mr-2 text-gray-500">download</span>
              <span className="font-medium">Export History to CSV</span>
            </div>
            <span className="material-icons text-gray-400 text-sm">chevron_right</span>
          </button>

          <button
            onClick={handleClearHistory}
            className="w-full flex justify-between items-center bg-red-50 dark:bg-red-900/10 hover:bg-red-100 dark:hover:bg-red-900/20 border border-red-200 dark:border-red-800/50 text-red-600 dark:text-red-400 py-3 px-4 rounded-md transition-colors"
          >
            <div className="flex items-center">
              <span className="material-icons mr-2">delete_forever</span>
              <span className="font-medium">Clear All History</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <header className="bg-surface-light dark:bg-surface-dark border-b border-border-light dark:border-border-dark shadow-sm sticky top-0 z-50">
        <div className="max-w-md mx-auto px-4 py-[14px] flex items-center justify-between relative">
          {/* Spacer for layout */}
          <div className="w-10"></div>

          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none pb-0.5">
            {/* Logo images for light/dark modes (approx 25% larger than h-10/40px => 50px) */}
            <img src="/logo.png" alt="Bradford Logistics Logo" className="h-[50px] w-auto object-contain dark:hidden" />
            <img src="/logowhite.png" alt="Bradford Logistics Logo" className="h-[50px] w-auto object-contain hidden dark:block" />
          </div>

          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="text-text-muted-light dark:text-text-muted-dark hover:text-primary dark:hover:text-primary p-2 rounded-full transition-colors focus:outline-none relative z-10"
            aria-label="Toggle Dark Mode"
          >
            <span className="material-icons">{isDarkMode ? 'light_mode' : 'dark_mode'}</span>
          </button>
        </div>
        <div className="h-1 w-full bg-secondary"></div>
      </header>

      <main className="flex-grow max-w-md mx-auto w-full p-4">
        <div className="mb-4">
          <h1 className="text-2xl font-bold dark:text-white">
            {activeTab === 'brief' && 'Good Morning, Team.'}
            {activeTab === 'history' && 'History'}
            {activeTab === 'settings' && 'Settings'}
          </h1>
          {activeTab === 'brief' && <p className="text-text-muted-light dark:text-text-muted-dark text-sm mt-1">Please complete the daily brief below.</p>}
        </div>

        {activeTab === 'brief' && renderBriefTab()}
        {activeTab === 'history' && renderHistoryTab()}
        {activeTab === 'settings' && renderSettingsTab()}
      </main>

      <nav className="bg-surface-light dark:bg-surface-dark border-t border-border-light dark:border-border-dark sticky bottom-0 w-full z-40 pb-safe shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <div className="max-w-md mx-auto flex justify-around">
          <button
            onClick={() => setActiveTab('brief')}
            className={`flex flex-col items-center py-3 px-6 ${activeTab === 'brief' ? 'text-primary dark:text-blue-400' : 'text-text-muted-light dark:text-text-muted-dark hover:text-primary dark:hover:text-primary'}`}
          >
            <span className="material-icons">event_note</span>
            <span className="text-[10px] font-semibold tracking-wide mt-1 uppercase">Brief</span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex flex-col items-center py-3 px-6 ${activeTab === 'history' ? 'text-primary dark:text-blue-400' : 'text-text-muted-light dark:text-text-muted-dark hover:text-primary dark:hover:text-primary'}`}
          >
            <span className="material-icons">history</span>
            <span className="text-[10px] font-semibold tracking-wide mt-1 uppercase">History</span>
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center py-3 px-6 ${activeTab === 'settings' ? 'text-primary dark:text-blue-400' : 'text-text-muted-light dark:text-text-muted-dark hover:text-primary dark:hover:text-primary'}`}
          >
            <span className="material-icons">settings</span>
            <span className="text-[10px] font-semibold tracking-wide mt-1 uppercase">Settings</span>
          </button>
        </div>
      </nav>
    </>
  )
}

export default App
