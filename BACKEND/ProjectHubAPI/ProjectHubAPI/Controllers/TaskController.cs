using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectHubAPI.DTOs;
using ProjectHubAPI.Services;
using System.Linq;

namespace ProjectHubAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class TaskController : ControllerBase
    {
        private readonly ITaskService _taskService;

        public TaskController(ITaskService taskService)
        {
            _taskService = taskService;
        }

        [HttpGet]
        public IActionResult GetTasks()
        {
            return Ok(_taskService.GetAllTasks());
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Manager")]
        public IActionResult CreateTask(CreateTaskDto taskDto)
        {
            var result = _taskService.CreateTask(taskDto);
            return Ok(result);
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Manager")]
        public IActionResult UpdateTask(int id, CreateTaskDto taskDto)
        {
            var result = _taskService.UpdateTask(id, taskDto);
            if (result == null) return NotFound();

            return Ok(result);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,Manager")]
        public IActionResult DeleteTask(int id)
        {
            var success = _taskService.DeleteTask(id);
            if (!success) return NotFound();

            return Ok();
        }

        [HttpPost("{id}/assign")]
        [Authorize(Roles = "Admin,Manager")]
        public IActionResult AssignTask(int id, [FromBody] int userId)
        {
            var success = _taskService.AssignTask(id, userId);
            if (!success) return NotFound("Task or User not found");

            return Ok("Task Assigned Successfully");
        }

        [HttpPut("{id}/status")]
        [Authorize(Roles = "Admin,Manager,Employee")]
        public IActionResult UpdateStatus(int id, [FromBody] string status)
        {
            var success = _taskService.UpdateStatus(id, status);
            if (!success) return NotFound();

            return Ok();
        }

        [HttpPost("{id}/proof")]
        [Authorize(Roles = "Admin,Manager,Employee")]
        public async Task<IActionResult> SubmitProof(int id, [FromBody] string proofUrl)
        {
            var success = await _taskService.SubmitProofAsync(id, proofUrl);
            if (!success) return NotFound();

            return Ok();
        }

        [HttpPost("{id}/upload")]
        [Authorize(Roles = "Admin,Manager,Employee")]
        public async Task<IActionResult> UploadProof(int id, IFormFile file)
        {
            if (file == null || file.Length == 0) return BadRequest("File is empty");

            using (var stream = file.OpenReadStream())
            {
                var fileUrl = await _taskService.UploadProofAsync(id, file.FileName, stream);
                if (string.IsNullOrEmpty(fileUrl)) return NotFound("Task not found");

                return Ok(new { url = fileUrl });
            }
        }

        [HttpPost("{id}/upload-folder")]
        [Authorize(Roles = "Admin,Manager,Employee")]
        public async Task<IActionResult> UploadFolder(int id, List<IFormFile> files)
        {
            if (files == null || files.Count == 0) return BadRequest("No files uploaded");

            var fileData = new List<(string fileName, Stream stream)>();
            foreach (var file in files)
            {
                fileData.Add((file.FileName, file.OpenReadStream()));
            }

            var folderUrl = await _taskService.UploadFolderAsync(id, fileData);
            if (string.IsNullOrEmpty(folderUrl)) return NotFound("Task not found");

            return Ok(new { url = folderUrl });
        }

        [HttpPost("{id}/comment")]
        [Authorize(Roles = "Admin,Manager,Employee")]
        public IActionResult AddComment(int id, [FromBody] string content)
        {
            var userIdStr = User.Claims.FirstOrDefault(c => c.Type == System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdStr, out int userId))
            {
                return Unauthorized("User ID not found in token");
            }

            var result = _taskService.AddComment(id, userId, content);
            if (result == null) return NotFound("Task not found");

            return Ok(result);
        }

        [HttpPut("comment/{id}")]
        [Authorize(Roles = "Admin,Manager,Employee")]
        public IActionResult UpdateComment(int id, [FromBody] string content)
        {
            var result = _taskService.UpdateComment(id, content);
            if (result == null) return NotFound("Comment not found");

            return Ok(result);
        }

        [HttpDelete("comment/{id}")]
        [Authorize(Roles = "Admin,Manager,Employee")]
        public IActionResult DeleteComment(int id)
        {
            var success = _taskService.DeleteComment(id);
            if (!success) return NotFound("Comment not found");

            return Ok();
        }
    }
}
