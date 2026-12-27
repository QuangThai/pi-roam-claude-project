# Pi Roam Project

Coordinate work from one conversation in Pi Roam. Give each task its own thread, share project instructions and files, and review results together.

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

3. Review the suggested tasks and choose **Approve and start**. If you see **Review proposals**, open it to edit the tasks first. Open a thread to reply directly or stay in the project conversation for the summary.

Keep Pi Roam running for background work and scheduled tasks.

## Documentation

[Project guide](docs/GUIDE.md) · [Development](docs/ARCHITECTURE.md) · [Tests](docs/TESTING.md) · [Changelog](CHANGELOG.md)

## License

[MIT](LICENSE) © 2026 Nguyen Quang Thai. The [prototype](prototype/) includes separately licensed assets.
