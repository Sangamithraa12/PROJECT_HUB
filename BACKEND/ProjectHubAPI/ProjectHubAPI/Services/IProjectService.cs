using ProjectHubAPI.DTOs;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.IO;

namespace ProjectHubAPI.Services
{
    public interface IProjectService
    {
        Task<IEnumerable<ProjectDto>> GetAllProjectsAsync();
        Task<ProjectDto> GetProjectByIdAsync(int id);
        ProjectDto CreateProject(CreateProjectDto projectDto);
        ProjectDto UpdateProject(int id, CreateProjectDto projectDto);
        bool DeleteProject(int id);
        Task<string> UploadProjectFileAsync(int id, string fileName, Stream stream);
        Task<string> UploadProjectFolderAsync(int id, List<ProjectFileData> files);
    }
}
