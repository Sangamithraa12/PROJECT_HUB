using ProjectHubAPI.Data;
using ProjectHubAPI.DTOs;
using ProjectHubAPI.Models;
using ProjectHubAPI.Services;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;

namespace ProjectHubAPI.Services
{
    public class ProjectFileData
    {
        public string FileName { get; set; }
        public Stream Stream { get; set; }
    }

    public class ProjectService : IProjectService
    {
        private readonly AppDbContext _context;
        private readonly Microsoft.AspNetCore.Hosting.IWebHostEnvironment _env;

        public ProjectService(AppDbContext context, Microsoft.AspNetCore.Hosting.IWebHostEnvironment env)
        {
            _context = context;
            _env = env;
        }

        public async Task<IEnumerable<ProjectDto>> GetAllProjectsAsync()
        {
            var projects = await _context.Projects.ToListAsync();
            return projects.Select(p => new ProjectDto
            {
                Id = p.Id,
                Name = p.Name,
                Description = p.Description,
                DueDate = p.DueDate,
                Budget = p.Budget,
                Status = p.Status,
                FilesUrl = p.FilesUrl
            });
        }

        public async Task<ProjectDto> GetProjectByIdAsync(int id)
        {
            var project = await _context.Projects.FindAsync(id);
            if (project == null) return null;

            var tasks = await _context.Tasks
                .Where(t => t.ProjectId == id)
                .Select(t => new TaskDto
                {
                    Id = t.Id,
                    Title = t.Title,
                    Status = t.Status,
                    ProjectId = t.ProjectId,
                    AssignedTo = t.AssignedTo,
                    AssignedToName = _context.Users.Where(u => u.Id == t.AssignedTo).Select(u => u.Name).FirstOrDefault(),
                    ProofUrl = t.ProofUrl
                }).ToListAsync();

            return new ProjectDto
            {
                Id = project.Id,
                Name = project.Name,
                Description = project.Description,
                DueDate = project.DueDate,
                Budget = project.Budget,
                Status = project.Status,
                FilesUrl = project.FilesUrl,
                Tasks = tasks
            };
        }

        public ProjectDto CreateProject(CreateProjectDto dto)
        {
            var project = new Project
            {
                Name = dto.Name,
                Description = dto.Description,
                DueDate = dto.DueDate,
                Budget = dto.Budget,
                Status = dto.Status,
                FilesUrl = dto.FilesUrl,
                StartDate = DateTime.UtcNow,
                EndDate = DateTime.UtcNow.AddMonths(1) 
            };

            _context.Projects.Add(project);
            _context.SaveChanges();

            return new ProjectDto
            {
                Id = project.Id,
                Name = project.Name,
                Description = project.Description,
                DueDate = project.DueDate,
                Budget = project.Budget,
                Status = project.Status,
                FilesUrl = project.FilesUrl
            };
        }

        public ProjectDto UpdateProject(int id, CreateProjectDto dto)
        {
            var project = _context.Projects.Find(id);
            if (project == null) return null;

            project.Name = dto.Name;
            project.Description = dto.Description;
            project.DueDate = dto.DueDate;
            project.Budget = dto.Budget;
            project.Status = dto.Status;
            project.FilesUrl = dto.FilesUrl;

            _context.SaveChanges();

            return new ProjectDto
            {
                Id = project.Id,
                Name = project.Name,
                Description = project.Description,
                DueDate = project.DueDate,
                Budget = project.Budget,
                Status = project.Status,
                FilesUrl = project.FilesUrl
            };
        }

        public bool DeleteProject(int id)
        {
            var project = _context.Projects.Find(id);
            if (project == null) return false;

            _context.Projects.Remove(project);
            _context.SaveChanges();
            return true;
        }

        public async Task<string> UploadProjectFileAsync(int id, string fileName, Stream fileStream)
        {
            var project = await _context.Projects.FindAsync(id);
            if (project == null) return null;

            var uploadDir = Path.Combine(_env.WebRootPath, "uploads", "projects");
            if (!Directory.Exists(uploadDir)) Directory.CreateDirectory(uploadDir);

            var uniqueFileName = $"{Guid.NewGuid()}_{fileName}";
            var filePath = Path.Combine(uploadDir, uniqueFileName);

            using (var destinationStream = new FileStream(filePath, FileMode.Create))
            {
                await fileStream.CopyToAsync(destinationStream);
            }

            var fileUrl = $"/uploads/projects/{uniqueFileName}";
            project.FilesUrl = fileUrl;
            await _context.SaveChangesAsync();

            return fileUrl;
        }

        public async Task<string> UploadProjectFolderAsync(int id, List<ProjectFileData> files)
        {
            var project = await _context.Projects.FindAsync(id);
            if (project == null) return null;

            var folderName = $"{Guid.NewGuid()}_files";
            var uploadDir = Path.Combine(_env.WebRootPath, "uploads", "projects", folderName);
            if (!Directory.Exists(uploadDir)) Directory.CreateDirectory(uploadDir);

            foreach (var file in files)
            {
                var filePath = Path.Combine(uploadDir, file.FileName);
                var subDir = Path.GetDirectoryName(filePath);
                if (!Directory.Exists(subDir)) Directory.CreateDirectory(subDir);

                using (var destinationStream = new FileStream(filePath, FileMode.Create))
                {
                    await file.Stream.CopyToAsync(destinationStream);
                }
            }

            var folderUrl = $"/uploads/projects/{folderName}"; 
            project.FilesUrl = folderUrl;
            await _context.SaveChangesAsync();

            return folderUrl;
        }
    }
}
