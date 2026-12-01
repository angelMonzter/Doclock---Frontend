export type FolderDeletionPreview = {
  nombre: string;
  archivos: number;
  subcarpetas: number;
  protegida: string | null;
  revision: string;
};

export interface FolderSafetyService {
  preview(id: string, signal?: AbortSignal): Promise<FolderDeletionPreview>;
  remove(id: string, revision: string): Promise<void>;
  protect(id: string, protectedFolder: boolean): Promise<void>;
}
