# Pi Roam Project

Coordinate work from one conversation in Pi Roam. Give each task its own thread, share project instructions and files, and review results together.

![The Atlas coordinator summarizes a release review with two threads ready for review.](docs/images/overview.png)

## Install

Use Node.js 26.15.1 or later and Pi Roam 1.11.0. With Pi Roam running, install the plugin from a local checkout.

```sh
git clone https://github.com/QuangThai/pi-roam-claude-project.git
cd pi-roam-claude-project
pi-roam plugin install .
```

Reload Coding and open **Projects**. The plugin works with stock Pi Roam and the optional Inkwell theme. For Windows setup or a named instance, see [Installation](docs/INSTALLATION.md).

## Try it

1. Configure a model provider in Pi Roam and create a project. Add instructions or link a working folder in **Context**.
2. Select **Start coordinator** and ask for a task.

   > Review the release notes and check the onboarding flow in separate threads.

3. Choose **Approve and start**. If you see **Review proposals**, open it, check the tasks and select **Start 2 threads**. Open a thread to reply directly or stay with the coordinator for a summary.

Keep Pi Roam running for background work and scheduled tasks.

![The coordinator proposes two tasks for approval before starting work.](docs/images/delegation.png)

<details>
<summary>View project instructions, pinned files and artifacts</summary>

![Atlas project context with a pinned onboarding checklist and two review artifacts.](docs/images/context.png)

</details>

*Screenshots show Inkwell with a sample project and scripted replies.*

## Documentation

[Project guide](docs/GUIDE.md) · [Development](docs/ARCHITECTURE.md) · [Tests](docs/TESTING.md) · [Changelog](CHANGELOG.md)

## License

[MIT](LICENSE) © 2026 Nguyen Quang Thai.
