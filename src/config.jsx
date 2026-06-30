import { createContext, useContext, useState } from 'react';

/* Client-instance configuration. `operator` and `firmName` drive the header
   context chips and the outreach signature/intro — configurable per client.
   Defaults match the prototype props (Luke / Spyglass Partners). */
const DEFAULTS = { operator: 'Luke', firmName: 'Spyglass Partners' };

const ConfigContext = createContext({ ...DEFAULTS, setConfig: () => {} });

export function ConfigProvider({ children, value }) {
  const [config, setConfig] = useState({ ...DEFAULTS, ...value });
  const update = (next) => setConfig((prev) => ({ ...prev, ...next }));
  return (
    <ConfigContext.Provider value={{ ...config, setConfig: update }}>
      {children}
    </ConfigContext.Provider>
  );
}

export function useConfig() {
  return useContext(ConfigContext);
}

/* The `user` object the engine expects for outreach. */
export function useUser() {
  const { operator, firmName } = useConfig();
  return { name: operator, company: firmName };
}
