// src/index.ts
import type { Request, Response } from 'express';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { ENV } from './constants';

const app = express();

const PORT = process.env.PORT || 3000;
// Middleware to serve static files from "public" folder
app.use(express.static(path.join(__dirname, 'public')));
// Parse JSON request bodies
app.use(express.json());

// Optional: Handle root route (index.html will be served automatically)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/api', (req: Request, res: Response) => {
  res.send('Hello, TypeScript Node.js Server!');
});
app.get('/api/ping', (req: Request, res: Response) => {
  res.json({ message: 'pong' });
});
app.get('/api/ping', (req: Request, res: Response) => {
  res.json({ message: 'pong' });
});

type ItemNode = { id: number; name: string; description?: string };
type CheckboxConfig = {
  values: Record<string, string>;
  checkboxes: Array<{ id: number; name: string; description?: string }>;
};
type ItemCheckboxValues = Record<string, number>;
type ItemNodeWithCheckbox = ItemNode & { checkboxValues?: ItemCheckboxValues };
type FolderNode = {
  id: number;
  name: string;
  description: string;
  children: FolderNode[];
  items?: ItemNodeWithCheckbox[];
};

function readCheckboxConfig(): CheckboxConfig {
  const raw = fs.readFileSync(ENV.CHECKBOX_FILE, 'utf8');
  return JSON.parse(raw) as CheckboxConfig;
}

function getMaxIdInTree(folders: FolderNode[]): number {
  let max = 0;
  function walk(nodes: FolderNode[]) {
    for (const node of nodes) {
      if (node.id > max) max = node.id;
      if (node.children?.length) walk(node.children);
    }
  }
  walk(folders);
  return max;
}

function getMaxItemIdInTree(folders: FolderNode[]): number {
  let max = 0;
  function walk(nodes: FolderNode[]) {
    for (const node of nodes) {
      if (node.items?.length) {
        for (const item of node.items) {
          if (item.id > max) max = item.id;
        }
      }
      if (node.children?.length) walk(node.children);
    }
  }
  walk(folders);
  return max;
}

function findFolderById(folders: FolderNode[], id: number): FolderNode | null {
  for (const node of folders) {
    if (node.id === id) return node;
    if (node.children?.length) {
      const found = findFolderById(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

function findItemById(folders: FolderNode[], itemId: number): ItemNodeWithCheckbox | null {
  function walk(nodes: FolderNode[]): ItemNodeWithCheckbox | null {
    for (const node of nodes) {
      if (node.items?.length) {
        for (const item of node.items) {
          if (item.id === itemId) return item;
        }
      }
      if (node.children?.length) {
        const found = walk(node.children);
        if (found) return found;
      }
    }
    return null;
  }
  return walk(folders);
}

app.get('/api/root-folders', (req: Request, res: Response) => {
  const rootFolders = fs.readFileSync(ENV.ROOT_FOLDERS_FILE, 'utf8');
  res.json(JSON.parse(rootFolders));
});
app.get('/api/root-folders/:id', (req: Request, res: Response) => {
  const rootFolders: FolderNode[] = JSON.parse(
    fs.readFileSync(ENV.ROOT_FOLDERS_FILE, 'utf8')
  );
  const id = parseInt(String(req.params.id ?? '0'), 10);
  const folder = findFolderById(rootFolders, id);
  if (!folder) {
    res.status(404).json({ error: 'Folder not found' });
    return;
  }
  res.json(folder);
});

app.post('/api/root-folders', (req: Request, res: Response) => {
  const rootFolders: FolderNode[] = JSON.parse(
    fs.readFileSync(ENV.ROOT_FOLDERS_FILE, 'utf8')
  );
  const maxId = getMaxIdInTree(rootFolders);
  const newRootFolder: FolderNode = {
    id: maxId + 1,
    name: req.body.name ?? '',
    description: req.body.description ?? '',
    children: [],
    items: [],
  };
  rootFolders.push(newRootFolder);
  fs.writeFileSync(ENV.ROOT_FOLDERS_FILE, JSON.stringify(rootFolders, null, 2));
  res.json(newRootFolder);
});
app.put('/api/root-folders/:id', (req: Request, res: Response) => {
  const rootFolders = fs.readFileSync(ENV.ROOT_FOLDERS_FILE, 'utf8');
  const updatedRootFolder = req.body;
  const id = parseInt(String(req.params.id ?? '0'), 10);
  const updatedRootFolders = JSON.parse(rootFolders).find((folder: any) => folder.id === id);
  fs.writeFileSync(ENV.ROOT_FOLDERS_FILE, JSON.stringify(updatedRootFolders, null, 2));
  res.json(updatedRootFolder);
});
app.delete('/api/root-folders/:id', (req: Request, res: Response) => {
  const rootFolders = fs.readFileSync(ENV.ROOT_FOLDERS_FILE, 'utf8');
  const id = parseInt(String(req.params.id ?? '0'), 10);
  const updatedRootFolders = JSON.parse(rootFolders).filter((folder: any) => folder.id !== id);
  fs.writeFileSync(ENV.ROOT_FOLDERS_FILE, JSON.stringify(updatedRootFolders, null, 2));
  res.json({ message: 'Root folder deleted' });
});

app.get('/api/checkbox-config', (req: Request, res: Response) => {
  try {
    res.json(readCheckboxConfig());
  } catch (err) {
    res.status(500).json({ error: 'Failed to read checkbox config' });
  }
});

/**
 * Update a single checkbox "status" for an item.
 * Stores numeric valueId (from checkbox.json values map) under item.checkboxValues[checkboxId].
 */
app.put('/api/items/:itemId/checkboxes/:checkboxId', (req: Request, res: Response) => {
  const itemId = parseInt(String(req.params.itemId ?? '0'), 10);
  const checkboxId = parseInt(String(req.params.checkboxId ?? '0'), 10);
  const valueIdRaw = (req.body as { valueId?: unknown } | undefined)?.valueId;
  const valueId = typeof valueIdRaw === 'number' ? valueIdRaw : parseInt(String(valueIdRaw ?? ''), 10);

  if (!Number.isFinite(itemId) || itemId <= 0) {
    res.status(400).json({ error: 'Invalid itemId' });
    return;
  }
  if (!Number.isFinite(checkboxId) || checkboxId <= 0) {
    res.status(400).json({ error: 'Invalid checkboxId' });
    return;
  }
  if (!Number.isFinite(valueId)) {
    res.status(400).json({ error: 'Invalid valueId' });
    return;
  }

  const config = readCheckboxConfig();
  const allowedCheckboxIds = new Set(config.checkboxes.map((c) => c.id));
  const allowedValueIds = new Set(Object.keys(config.values).map((k) => parseInt(k, 10)));

  if (!allowedCheckboxIds.has(checkboxId)) {
    res.status(400).json({ error: 'Unknown checkboxId' });
    return;
  }
  if (!allowedValueIds.has(valueId)) {
    res.status(400).json({ error: 'Unknown valueId' });
    return;
  }

  const rootFolders: FolderNode[] = JSON.parse(fs.readFileSync(ENV.ROOT_FOLDERS_FILE, 'utf8'));
  const item = findItemById(rootFolders, itemId);
  if (!item) {
    res.status(404).json({ error: 'Item not found' });
    return;
  }

  if (!item.checkboxValues) item.checkboxValues = {};
  item.checkboxValues[String(checkboxId)] = valueId;

  fs.writeFileSync(ENV.ROOT_FOLDERS_FILE, JSON.stringify(rootFolders, null, 2));
  res.json({ itemId, checkboxId, valueId, checkboxValues: item.checkboxValues });
});

/** Create a subfolder under a folder (root or any nested folder) by parent id */
app.post('/api/folders/:parentId/subfolders', (req: Request, res: Response) => {
  const parentId = parseInt(String(req.params.parentId ?? '0'), 10);
  const rootFolders: FolderNode[] = JSON.parse(
    fs.readFileSync(ENV.ROOT_FOLDERS_FILE, 'utf8')
  );
  const parent = findFolderById(rootFolders, parentId);
  if (!parent) {
    res.status(404).json({ error: 'Parent folder not found' });
    return;
  }
  if (!Array.isArray(parent.children)) parent.children = [];
  const maxId = getMaxIdInTree(rootFolders);
  const newSubfolder: FolderNode = {
    id: maxId + 1,
    name: req.body.name ?? '',
    description: req.body.description ?? '',
    children: [],
    items: [],
  };
  parent.children.push(newSubfolder);
  fs.writeFileSync(ENV.ROOT_FOLDERS_FILE, JSON.stringify(rootFolders, null, 2));
  res.status(201).json(newSubfolder);
});

/** Create an item in a folder. Item has name (title) and optional description. */
app.post('/api/folders/:folderId/items', (req: Request, res: Response) => {
  const folderId = parseInt(String(req.params.folderId ?? '0'), 10);
  const rootFolders: FolderNode[] = JSON.parse(
    fs.readFileSync(ENV.ROOT_FOLDERS_FILE, 'utf8')
  );
  const folder = findFolderById(rootFolders, folderId);
  if (!folder) {
    res.status(404).json({ error: 'Folder not found' });
    return;
  }
  if (!Array.isArray(folder.items)) folder.items = [];
  const maxItemId = getMaxItemIdInTree(rootFolders);
  const newItem: ItemNode = {
    id: maxItemId + 1,
    name: req.body.name ?? req.body.title ?? '',
    description: req.body.description ?? '',
  };
  folder.items.push(newItem);
  fs.writeFileSync(ENV.ROOT_FOLDERS_FILE, JSON.stringify(rootFolders, null, 2));
  res.status(201).json(newItem);
});

// Error handling for unknown routes
app.use((req, res) => {
  res.status(404).send('404 - Page Not Found');
});
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
