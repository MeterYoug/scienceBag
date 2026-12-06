"""Build and verify the portable student ZIP from an empty directory."""
import os
from pathlib import Path
import subprocess
import tempfile
import zipfile

project = Path(__file__).resolve().parents[1]
output = project / "dist" / "sciencebag-student.zip"
scratch = project / ".tmp"
scratch.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(prefix="student-package-", dir=scratch) as workspace:
    stage = Path(workspace) / "student"
    env = dict(os.environ, SCIENCEBAG_STUDENT_STAGE=str(stage))
    for script in ("build.mjs", "verify.mjs"):
        subprocess.run(["node", str(project / "scripts" / script)], cwd=project, env=env, check=True)
    if (stage / "previews").exists():
        raise RuntimeError("Design previews were included in the student build")
    archive = Path(workspace) / output.name
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as package:
        for source in sorted(stage.rglob("*")):
            if source.is_file():
                package.write(source, source.relative_to(stage))
    with zipfile.ZipFile(archive) as package:
        broken = package.testzip()
        if broken:
            raise RuntimeError(f"Unreadable package entry: {broken}")
        count = len(package.namelist())
    output.parent.mkdir(exist_ok=True)
    os.replace(archive, output)
print(f"{output.name}: {count} files, {output.stat().st_size / 1048576:.2f} MiB")
