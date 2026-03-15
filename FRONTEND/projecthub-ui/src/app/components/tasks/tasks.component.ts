import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TaskService } from '../../services/task.service';
import { ProjectService } from '../../services/project.service';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { of } from 'rxjs';
import { catchError, finalize, timeout } from 'rxjs/operators';
import { TaskItem, Project, CreateTaskDto, Comment } from '../../models/project.model';
import { HttpEvent, HttpEventType } from '@angular/common/http';
import { ViewChild, ElementRef } from '@angular/core';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, SidebarComponent],
  templateUrl: './tasks.component.html',
  styleUrls: ['./tasks.component.css']
})
export class TasksComponent implements OnInit {
  @ViewChild('chatScroll') private chatScrollContainer!: ElementRef;
  tasks: TaskItem[] = [];
  projects: Project[] = [];
  users: any[] = [];
  filterStatus: string | null = null;

  userRole: string = '';
  currentUserId: number = 0;
  showCreateModal: boolean = false;
  showEditModal: boolean = false;
  isCreatingTask: boolean = false;
  isUpdatingTask: boolean = false;
  
  showProofModal: boolean = false;
  proofUrlInput: string = '';
  selectedFile: File | null = null;
  selectedFolder: FileList | null = null;
  submittingTaskId: number | null = null;
  isSubmittingProof: boolean = false;
  uploadProgress: number = 0;
  
  newTask: CreateTaskDto = { title: '', status: 'Pending', projectId: 0, assignedTo: 0 };
  editingTask: TaskItem = { id: 0, title: '', status: '', projectId: 0, assignedTo: 0 };

  editingCommentId: number | null = null;
  editCommentContent: string = '';


  showChatDrawer: boolean = false;
  activeChatTask: TaskItem | null = null;
  chatCommentInput: string = '';

  constructor(
    public taskService: TaskService,
    public projectService: ProjectService,
    private userService: UserService,
    public auth: AuthService,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.userRole = this.auth.getUserRole();
    this.currentUserId = this.auth.getUserId();

    this.route.queryParams.subscribe(params => {
      this.filterStatus = params['status'] || null;
      this.loadTasks();
    });

    this.loadProjects();
    this.loadUsers();
  }

  openCreateModal(): void {
    this.loadUsers();
    this.showCreateModal = true;
  }

  loadTasks(): void {
    this.taskService.getTasks().pipe(
      timeout(30000),
      catchError(err => {
        console.error('Task loading failed:', err);
        return of([]);
      })
    ).subscribe((data: TaskItem[]) => {
      if (this.filterStatus) {
        this.tasks = data.filter(t => t.status === this.filterStatus);
      } else {
        this.tasks = data;
      }
      this.cdr.detectChanges();
    });
  }

  loadProjects(): void {
    this.projectService.getProjects().pipe(
      timeout(30000),
      catchError(err => {
        console.error('Project loading failed:', err);
        return of([]);
      })
    ).subscribe((data: Project[]) => {
      this.projects = data;
      this.cdr.detectChanges();
    });
  }

  isLoadingUsers: boolean = false;
  userLoadError: string = '';

  loadUsers(): void {
    this.isLoadingUsers = true;
    this.userLoadError = '';
    
    this.userService.getUsers().pipe(
      timeout(30000),
      catchError(error => {
        console.error('User fetch failed or timed out:', error);
        this.userLoadError = 'Connection failed. Please check if API is running.';
        return of([]);
      }),
      finalize(() => {
        this.isLoadingUsers = false;
      })
    ).subscribe(
      (data: any[]) => {
        if (!data || !Array.isArray(data)) {
          this.users = [];
          return;
        }
        this.users = data
          .map(u => ({
            id: u.id || u.Id,
            name: u.name || u.Name || 'Unknown User',
            email: u.email || u.Email || '',
            roleName: u.roleName || u.RoleName || (u.role && u.role.name) || (u.Role && u.Role.Name) || 'Member'
          }))
          .filter(u => u.roleName.toLowerCase().includes('employee'));
        this.cdr.detectChanges();
      }
    );
  }

  createTask(): void {
    if (this.isCreatingTask) return;
    this.isCreatingTask = true;
    this.cdr.detectChanges();

    this.taskService.createTask(this.newTask).pipe(
      timeout(10000),
      catchError(err => {
        console.error('Task creation failed:', err);
        return of(null);
      }),
      finalize(() => {
        this.isCreatingTask = false;
        this.cdr.detectChanges();
      })
    ).subscribe((res) => {
      if (res) {
        this.loadTasks();
        this.showCreateModal = false;
        this.newTask = { title: '', status: 'Pending', projectId: 0, assignedTo: 0 };
      }
    });
  }

  updateStatus(taskId: number, event: any): void {
    const status = event.target.value;
    this.taskService.updateStatus(taskId, status).subscribe(() => {
      this.loadTasks();
    });
  }

  openProofModal(taskId: number): void {
    this.submittingTaskId = taskId;
    this.proofUrlInput = this.tasks.find(t => t.id === taskId)?.proofUrl || '';
    this.selectedFile = null;
    this.selectedFolder = null;
    this.showProofModal = true;
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      this.selectedFolder = null;
      this.proofUrlInput = '';
    }
  }

  onFolderSelected(event: any): void {
    const files = event.target.files;
    if (files && files.length > 0) {
      this.selectedFolder = files;
      this.selectedFile = null;
      this.proofUrlInput = '';
    }
  }

  submitProof(): void {
    if (!this.submittingTaskId) return;
    
    this.isSubmittingProof = true;
    this.uploadProgress = 0;
    
    const onProgress = (event: HttpEvent<any>) => {
      if (event.type === HttpEventType.UploadProgress) {
        this.uploadProgress = Math.round(100 * event.loaded / (event.total || 1));
        this.cdr.detectChanges();
      } else if (event.type === HttpEventType.Response) {
        this.loadTasks();
        this.closeProofModal();
      }
    };

    const onError = (error: any) => {
      console.error('Upload failed', error);
      this.isSubmittingProof = false;
      this.cdr.detectChanges();
    };

    if (this.selectedFolder) {
      this.taskService.uploadFolder(this.submittingTaskId, this.selectedFolder).pipe(
        finalize(() => {
          this.isSubmittingProof = false;
          this.cdr.detectChanges();
        })
      ).subscribe({
        next: onProgress,
        error: onError
      });
    } else if (this.selectedFile) {
      this.taskService.uploadProof(this.submittingTaskId, this.selectedFile).pipe(
        finalize(() => {
          this.isSubmittingProof = false;
          this.cdr.detectChanges();
        })
      ).subscribe({
        next: onProgress,
        error: onError
      });
    } else if (this.proofUrlInput.trim()) {
      this.taskService.submitProof(this.submittingTaskId, this.proofUrlInput).pipe(
        finalize(() => {
          this.isSubmittingProof = false;
          this.cdr.detectChanges();
        })
      ).subscribe(() => {
        this.loadTasks();
        this.closeProofModal();
      });
    } else {
      this.isSubmittingProof = false;
    }
  }

  closeProofModal(): void {
    this.showProofModal = false;
    this.submittingTaskId = null;
    this.proofUrlInput = '';
    this.selectedFile = null;
    this.selectedFolder = null;
    this.uploadProgress = 0;
  }


  startEditComment(comment: Comment): void {
    this.editingCommentId = comment.id;
    this.editCommentContent = comment.content;
  }

  cancelEdit(): void {
    this.editingCommentId = null;
    this.editCommentContent = '';
  }

  updateComment(commentId: number): void {
    if (this.editCommentContent && this.editCommentContent.trim()) {
      this.taskService.updateComment(commentId, this.editCommentContent).subscribe(() => {
        this.editingCommentId = null;
        this.editCommentContent = '';
        this.loadTasks();
      });
    }
  }

  deleteComment(commentId: number): void {
    if (confirm('Are you sure you want to delete this comment?')) {
      this.taskService.deleteComment(commentId).subscribe(() => {
        this.loadTasks();
      });
    }
  }

  deleteTask(id: number): void {
    if (confirm('Are you sure you want to delete this task?')) {
      this.taskService.deleteTask(id).subscribe(() => {
        this.loadTasks();
      });
    }
  }

  openEditModal(task: TaskItem): void {
    this.editingTask = { ...task };
    this.loadUsers();
    this.showEditModal = true;
  }

  updateTask(): void {
    if (this.isUpdatingTask) return;
    this.isUpdatingTask = true;
    this.cdr.detectChanges();

    const dto: CreateTaskDto = {
        title: this.editingTask.title,
        status: this.editingTask.status,
        projectId: this.editingTask.projectId,
        assignedTo: this.editingTask.assignedTo
    };

    this.taskService.updateTask(this.editingTask.id, dto).pipe(
      timeout(30000),
      catchError(err => {
        console.error('Task update failed:', err);
        return of(null);
      }),
      finalize(() => {
        this.isUpdatingTask = false;
        this.cdr.detectChanges();
      })
    ).subscribe((res) => {
      if (res) {
        this.loadTasks();
        this.showEditModal = false;
      }
    });
  }

  logout(): void {
    this.auth.logout();
  }


  openChat(task: TaskItem): void {
    this.activeChatTask = task;
    this.showChatDrawer = true;
    this.chatCommentInput = '';
    this.cdr.detectChanges();
    this.scrollToBottom();
  }

  closeChat(): void {
    this.showChatDrawer = false;
    this.activeChatTask = null;
    this.cdr.detectChanges();
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      if (this.chatScrollContainer) {
        this.chatScrollContainer.nativeElement.scrollTop = this.chatScrollContainer.nativeElement.scrollHeight;
      }
    }, 100);
  }

  addChatComment(): void {
    if (!this.activeChatTask || !this.chatCommentInput.trim()) return;

    const taskId = this.activeChatTask.id;
    const content = this.chatCommentInput.trim();
    this.chatCommentInput = ''; // Clear input immediately for better UX
    
    this.taskService.addComment(taskId, content).pipe(
      catchError(err => {
        console.error('Chat failed:', err);
        alert('Failed to send message. Please try again.');
        this.chatCommentInput = content; // Restore input on failure
        return of(null);
      })
    ).subscribe((newComment: Comment | null) => {
      if (newComment && this.activeChatTask) {
        if (!this.activeChatTask.comments) this.activeChatTask.comments = [];
        this.activeChatTask.comments.push(newComment);
        
        // Also update in the main tasks list
        const taskIdx = this.tasks.findIndex(t => t.id === taskId);
        if (taskIdx !== -1) {
          if (!this.tasks[taskIdx].comments) this.tasks[taskIdx].comments = [];
          this.tasks[taskIdx].comments.push(newComment);
        }
        
        this.cdr.detectChanges();
        this.scrollToBottom();
      }
    });
  }
}
