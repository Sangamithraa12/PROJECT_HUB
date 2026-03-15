export interface Project {
    id: number;
    name: string;
    description: string;
    dueDate?: string | Date;
    budget?: number;
    status?: string;
    filesUrl?: string;
    tasks?: TaskItem[];
}

export interface CreateProjectDto {
    name: string;
    description: string;
    dueDate?: string | Date;
    budget?: number;
    status?: string;
    filesUrl?: string;
}

export interface TaskItem {
    id: number;
    title: string;
    status: string;
    projectId: number;
    projectName?: string;
    assignedTo: number;
    assignedToName?: string;
    proofUrl?: string;
    comments?: Comment[];
}

export interface CreateTaskDto {
    title: string;
    status: string;
    projectId: number;
    assignedTo: number;
    proofUrl?: string;
}

export interface Comment {
    id: number;
    content: string;
    userId: number;
    userName?: string;
    createdAt: string | Date;
}
