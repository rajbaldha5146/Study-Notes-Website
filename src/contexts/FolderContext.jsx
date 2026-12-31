import { createContext, useContext, useState, useCallback, useMemo } from "react";

const FolderContext = createContext();

export const useFolders = () => {
  const context = useContext(FolderContext);
  if (!context) {
    throw new Error("useFolders must be used within a FolderProvider");
  }
  return context;
};

export const FolderProvider = ({ children }) => {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [createModalState, setCreateModalState] = useState({
    isOpen: false,
    parentId: null,
  });

  const refreshFolders = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  const openCreateFolderModal = useCallback((parentId = null) => {
    setCreateModalState({ isOpen: true, parentId });
  }, []);

  const closeCreateFolderModal = useCallback(() => {
    setCreateModalState({ isOpen: false, parentId: null });
  }, []);

  const value = useMemo(
    () => ({
      refreshTrigger,
      refreshFolders,
      createModalState,
      openCreateFolderModal,
      closeCreateFolderModal,
    }),
    [refreshTrigger, refreshFolders, createModalState, openCreateFolderModal, closeCreateFolderModal]
  );

  return (
    <FolderContext.Provider value={value}>
      {children}
    </FolderContext.Provider>
  );
};
