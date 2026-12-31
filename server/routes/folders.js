import express from 'express';
import Folder from '../models/Folder.js';
import Note from '../models/Note.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateFolder, validateObjectId } from '../middleware/validation.js';

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateToken);

// Get all folders for the authenticated user
router.get('/', async (req, res) => {
  try {
    const folders = await Folder.find({ user: req.user._id, isTrash: { $ne: true } })
      .populate('parentFolder')
      .sort({ order: 1, createdAt: -1 });

    const noteCounts = await Note.aggregate([
      { $match: { user: req.user._id, isTrash: { $ne: true } } },
      { $group: { _id: '$folder', count: { $sum: 1 } } }
    ]);

    const countMap = {};
    noteCounts.forEach(item => {
      if (item._id) {
        countMap[item._id.toString()] = item.count;
      }
    });

    const foldersWithCount = folders.map(folder => {
      const obj = folder.toObject();
      obj.noteCount = countMap[folder._id.toString()] || 0;
      return obj;
    });

    res.json(foldersWithCount);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get folder tree structure for the authenticated user
router.get('/tree', async (req, res) => {
  try {
    const folders = await Folder.find({ user: req.user._id, isTrash: { $ne: true } }).populate('parentFolder');

    // Aggregate note counts per folder (excluding trashed notes)
    const noteCounts = await Note.aggregate([
      { $match: { user: req.user._id, isTrash: { $ne: true } } },
      { $group: { _id: '$folder', count: { $sum: 1 } } }
    ]);

    const countMap = {};
    noteCounts.forEach(item => {
      if (item._id) {
        countMap[item._id.toString()] = item.count;
      }
    });

    // Build tree structure with noteCount included
    const folderMap = {};
    const rootFolders = [];

    folders.forEach(folder => {
      const idStr = folder._id.toString();
      folderMap[idStr] = {
        ...folder.toObject(),
        noteCount: countMap[idStr] || 0,
        children: []
      };
    });

    folders.forEach(folder => {
      const idStr = folder._id.toString();
      if (folder.parentFolder) {
        const parentId = folder.parentFolder._id
          ? folder.parentFolder._id.toString()
          : folder.parentFolder.toString();
        if (folderMap[parentId]) {
          folderMap[parentId].children.push(folderMap[idStr]);
        }
      } else {
        rootFolders.push(folderMap[idStr]);
      }
    });

    res.json(rootFolders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Search notes within a specific folder
router.get('/:id/search', async (req, res) => {
  try {
    const { q } = req.query;
    const folder = await Folder.findOne({ _id: req.params.id, user: req.user._id });
    if (!folder) {
      return res.status(404).json({ message: 'Folder not found' });
    }
    
    let query = { folder: req.params.id, user: req.user._id, isTrash: { $ne: true } };
    if (q && q.trim()) {
      query.$and = [
        { isTrash: { $ne: true } },
        {
          $or: [
            { title: { $regex: q.trim(), $options: 'i' } },
            { content: { $regex: q.trim(), $options: 'i' } }
          ]
        }
      ];
    }
    
    const notes = await Note.find(query).sort({ createdAt: -1 }).lean();
    res.json({ notes });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single folder with notes for the authenticated user
router.get('/:id', async (req, res) => {
  try {
    const folder = await Folder.findOne({ _id: req.params.id, user: req.user._id });
    if (!folder) {
      return res.status(404).json({ message: 'Folder not found' });
    }
    
    const notes = await Note.find({ folder: req.params.id, user: req.user._id, isTrash: { $ne: true } }).sort({ episode: 1, createdAt: -1 });
    const subfolders = await Folder.find({ parentFolder: req.params.id, user: req.user._id, isTrash: { $ne: true } });
    
    res.json({
      folder,
      notes,
      subfolders
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create new folder for the authenticated user
router.post('/', validateFolder, async (req, res, next) => {
  try {
    const folder = new Folder({
      ...req.body,
      user: req.user._id
    });
    const savedFolder = await folder.save();
    res.status(201).json(savedFolder);
  } catch (error) {
    next(error);
  }
});

// Update folder for the authenticated user
router.put('/:id', async (req, res) => {
  try {
    const folder = await Folder.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!folder) {
      return res.status(404).json({ message: 'Folder not found' });
    }
    res.json(folder);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update folder order
router.patch('/reorder', async (req, res) => {
  try {
    const { folderOrders } = req.body; // Array of { id, order }
    
    if (!Array.isArray(folderOrders)) {
      return res.status(400).json({ message: 'folderOrders must be an array' });
    }
    
    // Update all folders in a single operation
    const bulkOps = folderOrders.map(({ id, order }) => ({
      updateOne: {
        filter: { _id: id, user: req.user._id },
        update: { $set: { order } }
      }
    }));
    
    await Folder.bulkWrite(bulkOps);
    res.json({ success: true, message: 'Folder order updated' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete folder for the authenticated user (with cascade)
router.delete('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const folderId = req.params.id;
    const userId = req.user._id;
    
    // Verify folder exists and belongs to user
    const folder = await Folder.findOne({ _id: folderId, user: userId });
    if (!folder) {
      return res.status(404).json({ success: false, message: 'Folder not found' });
    }
    
    // Recursive function to delete folder and all its contents
    const deleteFolderRecursive = async (id) => {
      // Find all subfolders
      const subfolders = await Folder.find({ parentFolder: id, user: userId });
      
      // Recursively delete subfolders
      for (const subfolder of subfolders) {
        await deleteFolderRecursive(subfolder._id);
      }
      
      // Soft-delete (move to trash) all notes in this folder
      await Note.updateMany(
        { folder: id, user: userId },
        { $set: { isTrash: true, deletedAt: new Date() } }
      );
      
      // Soft-delete the folder itself
      await Folder.findOneAndUpdate(
        { _id: id, user: userId },
        { $set: { isTrash: true } }
      );
    };
    
    // Start cascade delete
    await deleteFolderRecursive(folderId);
    
    res.json({ success: true, message: 'Folder deleted and notes moved to trash' });
  } catch (error) {
    next(error);
  }
});

export default router;