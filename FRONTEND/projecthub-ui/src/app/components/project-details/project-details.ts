import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProjectService } from '../../services/project.service';
import { AuthService } from '../../services/auth.service';
import { Project } from '../../models/project.model';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { catchError, finalize, timeout } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
  selector: 'app-project-details',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, SidebarComponent],
  templateUrl: './project-details.html',
  styleUrls: ['./project-details.css']
})
export class ProjectDetailsComponent implements OnInit {
  projectId: number = 0;
  project?: Project;
  isLoading: boolean = true;
  isUploading: boolean = false;
  userRole: string = '';
  errorMessage: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private projectService: ProjectService,
    private auth: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.userRole = this.auth.getUserRole();
    this.route.params.subscribe(params => {
      this.projectId = +params['id'];
      this.loadProjectDetails();
    });
  }

  loadProjectDetails(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.projectService.getProject(this.projectId).pipe(
      timeout(5000),
      catchError(err => {
        console.error('Error loading project details:', err);
        this.errorMessage = 'Could not load project details. Please ensure the backend API is running and migrations are applied.';
        this.isLoading = false;
        this.cdr.detectChanges();
        return of(undefined);
      }),
      finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
      })
    ).subscribe(data => {
      console.log('>>> [PROJECT DETAILS] Received data:', data);
      this.project = data;
      if (!data && !this.errorMessage) {
        this.errorMessage = 'Project not found.';
      }
      this.isLoading = false;
      this.cdr.detectChanges();
      console.log('>>> [PROJECT DETAILS] isLoading is now:', this.isLoading);
    });
  }

  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (file) {
      this.uploadFile(file);
    }
  }

  onFolderSelected(event: any): void {
    const files: FileList = event.target.files;
    if (files && files.length > 0) {
      this.uploadFolder(Array.from(files));
    }
  }

  uploadFile(file: File): void {
    this.isUploading = true;
    this.projectService.uploadFile(this.projectId, file).pipe(
      finalize(() => {
          this.isUploading = false;
          this.cdr.detectChanges();
      })
    ).subscribe({
      next: (res) => {
        if (this.project) {
          this.project.filesUrl = res.url;
        }
        this.cdr.detectChanges();
        alert('File uploaded successfully!');
      },
      error: (err) => {
        console.error('Upload failed:', err);
        alert('Upload failed. Please try again.');
      }
    });
  }

  uploadFolder(files: File[]): void {
    this.isUploading = true;
    this.projectService.uploadFolder(this.projectId, files).pipe(
      finalize(() => {
          this.isUploading = false;
          this.cdr.detectChanges();
      })
    ).subscribe({
      next: (res) => {
        if (this.project) {
          this.project.filesUrl = res.url;
        }
        this.cdr.detectChanges();
        alert('Folder uploaded successfully!');
      },
      error: (err) => {
        console.error('Upload failed:', err);
        alert('Upload failed. Please try again.');
      }
    });
  }

  getFileName(url?: string): string {
    if (!url) return '';
    return url.split('/').pop() || 'Uploaded Files';
  }

  isFolder(url?: string): boolean {
    if (!url) return false;
    return url.includes('_files') || url.includes('_proof');
  }

  hasTaskProofs(): boolean {
    return !!this.project?.tasks?.some(t => t.proofUrl);
  }
}
