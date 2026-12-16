# Remix of Bloom And Beyond Cards

Where gonna create an WEB AR Website. So I need you to create an Admin Page Add a batch of cards and for each card it will have a physical card preview ( the preview will be as big as a biz card with one side a image of a flower and the side a QR) the QR leads to a 5 question quiz & sign up that will unlock the AR image tracking that will activate that image

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/fef64813-5598-425c-bae1-0341e58d9a7d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## INGIDA Rewards CRM

Quiz signups are sent to the validated intake endpoint built into the INGIDA Rewards website, where they appear in its operator CRM under source `bloom`. No separate server or shared token needs to be configured.

To keep Bloom on the INGIDA domain without moving its data, add `bloom.ingida.com` as a custom domain to this existing deployment and configure the required DNS records with the hosting provider. No database migration is needed.
