import { useState } from 'react'
import { BrowserRouter,Routes,Route } from 'react-router-dom'
import './App.css'
import Login from './login'
import Dashboard from './dashboard'
import ManualCCTVAttendance from './manualAttendance'
import MonthlyAttendance from './salaryFetch'
import PayslipViewer from './PayslipViewer'
function App() {
  const [count, setCount] = useState(0)

  return (
 <BrowserRouter>
 <Routes>
  <Route path='/login' element={<Login/>}/>
    <Route path='/dashboard' element={<Dashboard/>}/>
    <Route path='/manual-attendance' element={<ManualCCTVAttendance/>}/>
        <Route path='/monthly-salary' element={<MonthlyAttendance/>}/>
        <Route path='/Payslips' element={<PayslipViewer/>}/>
 </Routes>
 </BrowserRouter>
  )
}

export default App
