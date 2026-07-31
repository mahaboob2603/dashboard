import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import Dashboard from './pages/Dashboard';
import MasterData from './pages/MasterData';
import SupplyDemand from './pages/SupplyDemand';
import IndentFulfilment from './pages/IndentFulfilment';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="supply-demand" element={<SupplyDemand />} />
          <Route path="indent-fulfilment" element={<IndentFulfilment />} />
          <Route path="master-data" element={<MasterData />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
