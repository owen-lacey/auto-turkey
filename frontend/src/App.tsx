import { Kitchen } from './Kitchen';
import { NamePrompt } from './components/NamePrompt';
import { useIdentity } from './hooks/useIdentity';
import './App.css';

function App() {
  const { name, setName } = useIdentity();
  if (!name) return <NamePrompt onSubmit={setName} />;
  return <Kitchen name={name} onRename={setName} />;
}

export default App;
