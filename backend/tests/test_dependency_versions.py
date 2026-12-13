from importlib.metadata import version

import pytest
from packaging.version import Version


@pytest.mark.parametrize(
    ("dependency", "fixed_version"),
    [
        ("starlette", "1.3.1"),  # PYSEC-2026-249
        ("pytest", "9.0.3"),  # PYSEC-2026-1845
    ],
)
def test_dependency_meets_security_floor(dependency, fixed_version):
    installed = Version(version(dependency))
    assert installed >= Version(fixed_version), (
        f"{dependency} {installed} is below the security floor {fixed_version}"
    )
