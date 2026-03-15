using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectHubAPI.DTOs;
using ProjectHubAPI.Services;
using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using System.Linq;

namespace ProjectHubAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ProjectController : ControllerBase
    {
        private readonly IProjectService _projectService;

        public ProjectController(IProjectService projectService)
        {
            _projectService = projectService;
        }

        [HttpGet]
        public async Task<IActionResult> GetProjects()
        {
            return Ok(await _projectService.GetAllProjectsAsync());
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetProject(int id)
        {
            var result = await _projectService.GetProjectByIdAsync(id);
            if (result == null) return NotFound();
            return Ok(result);
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Manager")]
        public IActionResult CreateProject(CreateProjectDto projectDto)
        {
            var result = _projectService.CreateProject(projectDto);
            return Ok(result);
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Manager")]
        public IActionResult UpdateProject(int id, CreateProjectDto projectDto)
        {
            var result = _projectService.UpdateProject(id, projectDto);
            if (result == null) return NotFound();

            return Ok(result);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,Manager")]
        public IActionResult DeleteProject(int id)
        {
            var success = _projectService.DeleteProject(id);
            if (!success) return NotFound();

            return Ok();
        }

        [HttpPost("{id}/upload")]
        [Authorize(Roles = "Admin,Manager,Employee")]
        public async Task<IActionResult> UploadFile(int id, IFormFile file)
        {
            if (file == null || file.Length == 0) return BadRequest("File is empty");

            using (var stream = file.OpenReadStream())
            {
                var fileUrl = await _projectService.UploadProjectFileAsync(id, file.FileName, stream);
                if (string.IsNullOrEmpty(fileUrl)) return NotFound("Project not found");

                return Ok(new { url = fileUrl });
            }
        }

        [HttpPost("{id}/upload-folder")]
        [Authorize(Roles = "Admin,Manager,Employee")]
        public async Task<IActionResult> UploadFolder(int id, List<IFormFile> files)
        {
            if (files == null || files.Count == 0) return BadRequest("No files uploaded");

            var fileData = new List<ProjectFileData>();
            foreach (var file in files)
            {
                fileData.Add(new ProjectFileData { FileName = file.FileName, Stream = file.OpenReadStream() });
            }

            var folderUrl = await _projectService.UploadProjectFolderAsync(id, fileData);
            if (string.IsNullOrEmpty(folderUrl)) return NotFound("Project not found");

            return Ok(new { url = folderUrl });
        }
    }
}
